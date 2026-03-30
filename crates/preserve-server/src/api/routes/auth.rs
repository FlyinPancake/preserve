use axum::{Extension, debug_handler, extract::Query, response::Redirect};
use cookie::SameSite;
use sea_orm::DatabaseConnection;
use tower_cookies::{Cookie, Cookies, Key};
use tracing::{debug, warn};
use utoipa_axum::routes;

use crate::{
    api::{models::AuthCallbackParams, routes::Router},
    config::Config,
    error::{AuthError, AuthResult},
    services::{
        self,
        auth::{AUTH_COOKIE_NAME, OidcClient},
    },
};

const LOGIN_COOKIE_NAME: &str = "login";

pub fn router() -> Router {
    Router::new()
        .routes(routes!(login))
        .routes(routes!(callback))
        .routes(routes!(logout))
}

/// Login
#[debug_handler]
#[utoipa::path(get, path = "/login")]
pub async fn login(
    Extension(config): Extension<Config>,
    Extension(db): Extension<DatabaseConnection>,
    Extension(oidc): Extension<OidcClient>,
    cookies: Cookies,
) -> AuthResult<Redirect> {
    debug!("received /auth/login request");
    let login_start = services::auth::begin_login(&db, &oidc)
        .await
        .map_err(|err| {
            warn!(error = %err, "auth login start failed");
            AuthError::from_app(&config.auth.frontend_url, err)
        })?;

    cookies.add(
        Cookie::build((LOGIN_COOKIE_NAME, login_start.login_session_id.to_string()))
            .http_only(true)
            .same_site(SameSite::Lax)
            .secure(!config.auth.oidc_allow_insecure)
            .path("/auth")
            .build(),
    );

    debug!(login_session_id = %login_start.login_session_id, "redirecting browser to oidc provider");

    Ok(Redirect::to(&login_start.authorization_url))
}

/// Callback
#[debug_handler]
#[utoipa::path(get, path = "/callback", params(AuthCallbackParams))]
pub async fn callback(
    Query(params): Query<AuthCallbackParams>,
    Extension(config): Extension<Config>,
    Extension(oidc): Extension<OidcClient>,
    Extension(db): Extension<DatabaseConnection>,
    Extension(key): Extension<Key>,
    cookies: Cookies,
) -> AuthResult<Redirect> {
    debug!(
        has_code = params.code.is_some(),
        has_state = params.state.is_some(),
        provider_error = params.error.as_deref().unwrap_or("none"),
        "received /auth/callback request"
    );
    let login_cookie = cookies
        .get(LOGIN_COOKIE_NAME)
        .ok_or_else(|| AuthError::new(&config.auth.frontend_url, "missing_login_cookie"))?;
    let login_session_id = login_cookie
        .value()
        .parse()
        .map_err(|_| AuthError::new(&config.auth.frontend_url, "invalid_login_cookie"))?;
    debug!(login_session_id = %login_session_id, "resolved login session from callback cookie");
    cookies.remove(Cookie::build(LOGIN_COOKIE_NAME).path("/auth").build());

    let auth_session =
        services::auth::complete_login(&db, &oidc, login_session_id, params, &config.auth)
            .await
            .map_err(|err| {
                warn!(login_session_id = %login_session_id, error = %err, "auth callback failed");
                AuthError::from_app(&config.auth.frontend_url, err)
            })?;

    cookies.signed(&key).add(
        Cookie::build((AUTH_COOKIE_NAME, auth_session.id.to_string()))
            .http_only(true)
            .same_site(SameSite::Lax)
            .secure(!config.auth.oidc_allow_insecure)
            .path("/")
            .build(),
    );

    debug!(auth_session_id = %auth_session.id, "oidc callback completed successfully");

    Ok(Redirect::to(&config.auth.frontend_url))
}

/// Logout
#[debug_handler]
#[utoipa::path(post, path = "/logout")]
pub async fn logout(
    Extension(config): Extension<Config>,
    Extension(db): Extension<DatabaseConnection>,
    Extension(key): Extension<Key>,
    cookies: Cookies,
) -> AuthResult<Redirect> {
    if let Some(auth_cookie) = cookies.signed(&key).get(AUTH_COOKIE_NAME) {
        if let Ok(session_id) = auth_cookie.value().parse() {
            debug!(auth_session_id = %session_id, "processing logout request");
            services::auth::delete_auth_session(&db, session_id)
                .await
                .map_err(|err| {
                    warn!(auth_session_id = %session_id, error = %err, "auth logout failed");
                    AuthError::from_app(&config.auth.frontend_url, err)
                })?;
        } else {
            warn!("received auth cookie during logout but failed to parse session id");
        }
        cookies.remove(Cookie::build(AUTH_COOKIE_NAME).path("/").build());
    }

    Ok(Redirect::to(&config.auth.frontend_url))
}
