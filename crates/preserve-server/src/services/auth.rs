use openidconnect::{
    AuthorizationCode, ClientId, ClientSecret, DiscoveryError, EndpointMaybeSet, EndpointNotSet,
    EndpointSet, IssuerUrl, LanguageTag, Nonce, PkceCodeVerifier, RedirectUrl, TokenResponse,
    core::{CoreClient, CoreProviderMetadata},
};
use reqwest::{Url, redirect::Policy};
use sea_orm::{
    ActiveModelTrait, ActiveValue::Set, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter,
    TransactionTrait,
};
use serde_json::Value;
use tracing::{debug, info, warn};
use uuid::Uuid;

use crate::{
    api::models::{AuthCallbackParams, CreateLoginSession},
    config::AuthConfig,
    db,
    error::{AppError, AppResult},
};

pub type OidcClient = CoreClient<
    EndpointSet,
    EndpointNotSet,
    EndpointNotSet,
    EndpointNotSet,
    EndpointMaybeSet,
    EndpointMaybeSet,
>;

pub const AUTH_COOKIE_NAME: &str = "auth";

const LOGIN_SESSION_EXPIRY_SECONDS: i64 = 300;
const AUTH_SESSION_EXPIRY_HOURS: i64 = 24;

pub struct LoginStart {
    pub authorization_url: String,
    pub login_session_id: Uuid,
}

pub async fn build_oidc_client(config: &AuthConfig) -> AppResult<OidcClient> {
    let http = auth_http_client(config)?;
    info!(
        issuer = %config.oidc_issuer_url,
        redirect_url = %config.oidc_redirect_url,
        "building oidc client"
    );
    let provider_metadata = discover_provider_metadata(config, &http).await?;
    info!("oidc discovery completed");

    Ok(CoreClient::from_provider_metadata(
        provider_metadata,
        ClientId::new(config.oidc_client_id.clone()),
        Some(ClientSecret::new(config.oidc_client_secret.clone())),
    )
    .set_redirect_uri(RedirectUrl::from_url(config.oidc_redirect_url.clone())))
}

async fn discover_provider_metadata(
    config: &AuthConfig,
    http: &reqwest::Client,
) -> AppResult<CoreProviderMetadata> {
    match CoreProviderMetadata::discover_async(
        IssuerUrl::new(config.oidc_issuer_url.clone()).unwrap(),
        http,
    )
    .await
    {
        Ok(metadata) => {
            debug!("oidc discovery succeeded without issuer normalization");
            Ok(metadata)
        }
        Err(DiscoveryError::Validation(_)) => {
            warn!(
                issuer = %config.oidc_issuer_url,
                "oidc discovery reported issuer mismatch; retrying with normalized discovery document"
            );
            discover_provider_metadata_with_issuer_normalization(config, http).await
        }
        Err(source) => Err(AppError::OidcDiscovery {
            source: Box::new(source),
        }),
    }
}

fn auth_http_client(config: &AuthConfig) -> Result<reqwest::Client, reqwest::Error> {
    reqwest::ClientBuilder::new()
        .redirect(Policy::none())
        .danger_accept_invalid_certs(config.oidc_allow_insecure)
        .build()
}

async fn discover_provider_metadata_with_issuer_normalization(
    config: &AuthConfig,
    http: &reqwest::Client,
) -> AppResult<CoreProviderMetadata> {
    let configured_issuer: Url = config
        .oidc_issuer_url
        .parse()
        .expect("configured issuer should be a valid url");
    let discovery_url = well_known_url(configured_issuer.clone());

    let discovery_document = http
        .get(discovery_url)
        .send()
        .await?
        .error_for_status()?
        .text()
        .await?;
    let document: Value =
        serde_json::from_str(&discovery_document).map_err(|source| AppError::OidcDiscovery {
            source: Box::new(source),
        })?;
    let discovered_issuer = document
        .get("issuer")
        .and_then(Value::as_str)
        .ok_or_else(|| AppError::OidcDiscovery {
            source: Box::new(std::io::Error::other(
                "oidc discovery document did not contain an issuer string",
            )),
        })?;

    if !issuer_matches_ignoring_trailing_slash(discovered_issuer, configured_issuer.as_str()) {
        warn!(
            discovered_issuer,
            ?configured_issuer,
            "oidc discovery issuer mismatch was not just a trailing slash difference"
        );
        return Err(AppError::OidcDiscovery {
            source: Box::new(std::io::Error::other(format!(
                "unexpected issuer URI `{discovered_issuer}` (expected `{configured_issuer}`)"
            ))),
        });
    }

    info!(
        discovered_issuer,
        ?configured_issuer,
        "accepting oidc issuer mismatch caused only by trailing slash difference"
    );

    serde_json::from_value(document).map_err(|source| AppError::OidcDiscovery {
        source: Box::new(source),
    })
}

fn well_known_url(mut issuer_url: reqwest::Url) -> reqwest::Url {
    let issuer_path = issuer_url.path().trim_end_matches('/');

    if issuer_path.is_empty() {
        issuer_url.set_path("/.well-known/openid-configuration");
    } else {
        issuer_url.set_path(&format!("{issuer_path}/.well-known/openid-configuration"));
    }

    issuer_url.set_query(None);
    issuer_url.set_fragment(None);

    issuer_url
}

fn issuer_matches_ignoring_trailing_slash(lhs: &str, rhs: &str) -> bool {
    lhs.trim_end_matches('/') == rhs.trim_end_matches('/')
}

pub async fn create_login_session(
    db: &DatabaseConnection,
    CreateLoginSession {
        csrf,
        nonce,
        pkce_verifier,
    }: CreateLoginSession,
) -> AppResult<db::auth_login_session::Model> {
    let expires_at = chrono::Utc::now() + chrono::Duration::seconds(LOGIN_SESSION_EXPIRY_SECONDS);

    let session = db::auth_login_session::ActiveModel {
        csrf: Set(csrf),
        nonce: Set(nonce),
        pkce_verifier: Set(pkce_verifier),
        expires_at: Set(expires_at),
        ..Default::default()
    }
    .insert(db)
    .await
    .map_err(AppError::from)?;

    debug!(login_session_id = %session.id, expires_at = %session.expires_at, "created login session");

    Ok(session)
}

pub async fn begin_login(db: &DatabaseConnection, oidc: &OidcClient) -> AppResult<LoginStart> {
    let (pkce_code_challenge, pkce_verifier) =
        openidconnect::PkceCodeChallenge::new_random_sha256();

    let (auth_url, csrf, nonce) = oidc
        .authorize_url(
            openidconnect::core::CoreAuthenticationFlow::AuthorizationCode,
            openidconnect::CsrfToken::new_random,
            Nonce::new_random,
        )
        .add_scope(openidconnect::Scope::new("openid".to_string()))
        .add_scope(openidconnect::Scope::new("profile".to_string()))
        .add_scope(openidconnect::Scope::new("email".to_string()))
        .set_pkce_challenge(pkce_code_challenge)
        .url();

    let login_session = create_login_session(
        db,
        CreateLoginSession {
            csrf: csrf.into_secret(),
            nonce: nonce.secret().clone(),
            pkce_verifier: pkce_verifier.into_secret(),
        },
    )
    .await?;

    debug!(
        login_session_id = %login_session.id,
        expires_at = %login_session.expires_at,
        "started oidc login flow"
    );

    Ok(LoginStart {
        authorization_url: auth_url.to_string(),
        login_session_id: login_session.id,
    })
}

pub async fn get_login_session(
    db: &DatabaseConnection,
    session_id: Uuid,
) -> AppResult<Option<db::auth_login_session::Model>> {
    db::auth_login_session::Entity::find_by_id(session_id)
        .one(db)
        .await
        .map_err(Into::into)
}

pub async fn delete_login_session(db: &DatabaseConnection, session_id: Uuid) -> AppResult<()> {
    db::auth_login_session::Entity::delete_by_id(session_id)
        .exec(db)
        .await?;

    Ok(())
}

pub async fn complete_login(
    db: &DatabaseConnection,
    oidc: &OidcClient,
    login_session_id: Uuid,
    params: AuthCallbackParams,
    config: &AuthConfig,
) -> AppResult<db::auth_session::Model> {
    debug!(login_session_id = %login_session_id, "completing oidc login flow");

    let login_session = get_login_session(db, login_session_id)
        .await?
        .ok_or_else(|| AppError::OidcLogin {
            reason: "login session not found".to_string(),
        })?;

    delete_login_session(db, login_session.id).await?;

    if login_session.expires_at <= chrono::Utc::now() {
        warn!(login_session_id = %login_session.id, expires_at = %login_session.expires_at, "oidc login session expired before callback completed");
        return Err(AppError::OidcLogin {
            reason: "login session expired".to_string(),
        });
    }

    if let Some(error) = params.error {
        warn!(
            login_session_id = %login_session.id,
            provider_error = %error,
            has_description = params.error_description.is_some(),
            "oidc provider returned an error to callback"
        );
        let reason = params
            .error_description
            .map(|description| format!("{error}: {description}"))
            .unwrap_or(error);
        return Err(AppError::OidcLogin { reason });
    }

    let code = params.code.ok_or_else(|| AppError::OidcLogin {
        reason: "missing authorization code".to_string(),
    })?;
    let state = params.state.ok_or_else(|| AppError::OidcLogin {
        reason: "missing state parameter".to_string(),
    })?;

    if state != login_session.csrf {
        warn!(login_session_id = %login_session.id, "oidc callback state mismatch");
        return Err(AppError::OidcLogin {
            reason: "state mismatch".to_string(),
        });
    }

    debug!(login_session_id = %login_session.id, "oidc callback parameters validated");

    login_user(
        db,
        oidc,
        AuthorizationCode::new(code),
        PkceCodeVerifier::new(login_session.pkce_verifier),
        Nonce::new(login_session.nonce),
        config,
    )
    .await
}

pub async fn login_user(
    db: &DatabaseConnection,
    oidc: &OidcClient,
    code: AuthorizationCode,
    code_verifier: PkceCodeVerifier,
    expected_nonce: Nonce,
    config: &AuthConfig,
) -> AppResult<db::auth_session::Model> {
    debug!("exchanging oidc authorization code for tokens");
    let claims =
        exchange_and_verify_claims(oidc, code, code_verifier, expected_nonce, config).await?;
    debug!(issuer = %claims.issuer_url, subject = %claims.subject, "oidc claims verified");
    let user_id = find_or_create_user(db, claims).await?;
    debug!(user_id = %user_id, "resolved internal user from oidc identity");
    create_auth_session(db, user_id).await
}

struct VerifiedIdentityClaims {
    subject: String,
    issuer_url: String,
    email: Option<String>,
    name: Option<String>,
    username: Option<String>,
}

async fn exchange_and_verify_claims(
    oidc: &OidcClient,
    code: AuthorizationCode,
    code_verifier: PkceCodeVerifier,
    expected_nonce: Nonce,
    config: &AuthConfig,
) -> AppResult<VerifiedIdentityClaims> {
    let http = auth_http_client(config)?;
    let token_request = oidc
        .exchange_code(code)
        .map_err(|source| AppError::OidcLogin {
            reason: format!("oidc client configuration error: {source}"),
        })?;
    let token_response = token_request
        .set_pkce_verifier(code_verifier)
        .request_async(&http)
        .await
        .map_err(|source| AppError::OidcLogin {
            reason: format!("token exchange failed: {source}"),
        })?;
    debug!("oidc token exchange succeeded");

    let id_token = token_response.id_token().ok_or(AppError::OidcLogin {
        reason: "missing id token".to_string(),
    })?;

    let claims = id_token
        .claims(&oidc.id_token_verifier(), &expected_nonce)
        .map_err(|source| AppError::OidcLogin {
            reason: format!("id token validation failed: {source}"),
        })?;

    Ok(VerifiedIdentityClaims {
        subject: claims.subject().to_string(),
        issuer_url: claims.issuer().to_string(),
        email: claims.email().cloned().map(String::from),
        name: claims
            .name()
            .as_ref()
            .and_then(|value| value.get(None::<&LanguageTag>))
            .cloned()
            .map(String::from),
        username: claims.preferred_username().cloned().map(String::from),
    })
}

async fn find_or_create_user(
    db: &DatabaseConnection,
    claims: VerifiedIdentityClaims,
) -> AppResult<Uuid> {
    let identity = db::auth_identity::Entity::find()
        .filter(db::auth_identity::Column::IssuerUrl.eq(&claims.issuer_url))
        .filter(db::auth_identity::Column::Subject.eq(&claims.subject))
        .one(db)
        .await?;

    match identity {
        Some(identity) => {
            debug!(user_id = %identity.user_id, issuer = %claims.issuer_url, subject = %claims.subject, "matched existing oidc identity");
            Ok(identity.user_id)
        }
        None => {
            info!(issuer = %claims.issuer_url, subject = %claims.subject, "no oidc identity match found; provisioning local user");
            create_user_for_identity(db, claims).await
        }
    }
}

async fn create_user_for_identity(
    db: &DatabaseConnection,
    claims: VerifiedIdentityClaims,
) -> AppResult<Uuid> {
    let tx = db.begin().await?;
    let user = db::user::ActiveModel {
        username: Set(claims
            .username
            .clone()
            .unwrap_or_else(|| fallback_username(&claims))),
        name: Set(claims.name.clone()),
        ..Default::default()
    }
    .insert(&tx)
    .await?;

    db::auth_identity::ActiveModel {
        user_id: Set(user.id),
        subject: Set(claims.subject),
        issuer_url: Set(claims.issuer_url),
        ..Default::default()
    }
    .insert(&tx)
    .await?;

    tx.commit().await?;

    info!(user_id = %user.id, "created local user for oidc identity");

    Ok(user.id)
}

fn fallback_username(claims: &VerifiedIdentityClaims) -> String {
    claims
        .email
        .clone()
        .unwrap_or_else(|| format!("oidc_{}", Uuid::new_v4().simple()))
}

pub async fn create_auth_session(
    db: &DatabaseConnection,
    user_id: Uuid,
) -> AppResult<db::auth_session::Model> {
    let expires_at = chrono::Utc::now() + chrono::Duration::hours(AUTH_SESSION_EXPIRY_HOURS);

    let session = db::auth_session::ActiveModel {
        user_id: Set(user_id),
        expires_at: Set(expires_at),
        ..Default::default()
    }
    .insert(db)
    .await
    .map_err(AppError::from)?;

    debug!(auth_session_id = %session.id, user_id = %session.user_id, expires_at = %session.expires_at, "created auth session");

    Ok(session)
}

pub async fn get_auth_session(
    db: &DatabaseConnection,
    session_id: Uuid,
) -> AppResult<Option<db::auth_session::Model>> {
    db::auth_session::Entity::find_by_id(session_id)
        .one(db)
        .await
        .map_err(Into::into)
}

pub async fn delete_auth_session(db: &DatabaseConnection, session_id: Uuid) -> AppResult<()> {
    db::auth_session::Entity::delete_by_id(session_id)
        .exec(db)
        .await?;

    Ok(())
}

pub async fn delete_expired_sessions(db: &DatabaseConnection) -> AppResult<()> {
    let now = chrono::Utc::now();

    db::auth_session::Entity::delete_many()
        .filter(db::auth_session::Column::ExpiresAt.lt(now))
        .exec(db)
        .await?;

    db::auth_login_session::Entity::delete_many()
        .filter(db::auth_login_session::Column::ExpiresAt.lt(now))
        .exec(db)
        .await?;

    Ok(())
}
