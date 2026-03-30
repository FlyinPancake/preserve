use axum::{Extension, Json, routing::get};
use tower_cookies::{CookieManagerLayer, Key};
use sea_orm::DatabaseConnection;
use utoipa::{
    Modify, OpenApi,
    openapi::{
        Components,
        security::{ApiKey, ApiKeyValue, SecurityScheme},
    },
};
use utoipa_scalar::{Scalar, Servable};

use crate::{
    config::Config,
    error::AppResult,
    services::{self, auth::AUTH_COOKIE_NAME},
};

pub mod middleware;
pub mod models;
pub mod routes;

#[derive(utoipa::OpenApi)]
#[openapi(components(responses()), modifiers(&SecurityAddon))]
struct Api;

pub const AUTH_SECURITY_SCHEME_NAME: &str = "auth_cookie";

struct SecurityAddon;

impl Modify for SecurityAddon {
    fn modify(&self, openapi: &mut utoipa::openapi::OpenApi) {
        let components = openapi.components.get_or_insert_with(Components::new);
        components.add_security_scheme(
            AUTH_SECURITY_SCHEME_NAME,
            SecurityScheme::ApiKey(ApiKey::Cookie(ApiKeyValue::with_description(
                AUTH_COOKIE_NAME,
                "Session cookie returned by Preserve auth",
            ))),
        );
    }
}

pub async fn serve(db: &DatabaseConnection, config: &Config) -> AppResult<()> {
    let oidc_client = services::auth::build_oidc_client(&config.auth).await?;

    assert!(
        config.auth.session_cookie_secret.len() >= 32,
        "PRESERVE_SESSION_COOKIE_SECRET must be at least 32 bytes, got {}",
        config.auth.session_cookie_secret.len()
    );
    let cookie_key = Key::derive_from(config.auth.session_cookie_secret.as_bytes());

    let (router, api) = routes::router().split_for_parts();
    let api = Api::openapi().merge_from(api);
    let app = router
        .merge(Scalar::with_url("/docs", api.clone()))
        .route("/docs/openapi.json", get(async move || Json(api)))
        .layer(Extension::<DatabaseConnection>(db.clone()))
        .layer(Extension(oidc_client))
        .layer(CookieManagerLayer::new())
        .layer(Extension(cookie_key))
        .layer(Extension(config.clone()));

    let listener = tokio::net::TcpListener::bind("0.0.0.0:3000")
        .await
        .expect("failed to bind to 0.0.0.0:3000");

    axum::serve(
        listener,
        axum::ServiceExt::<axum::http::Request<axum::body::Body>>::into_make_service(app),
    )
    .await?;

    Ok(())
}
