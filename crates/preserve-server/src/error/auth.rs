use axum::response::{IntoResponse, Redirect, Response};
use reqwest::Url;

use super::AppError;

pub type AuthResult<T> = Result<T, AuthError>;

#[derive(Debug)]
pub struct AuthError {
    redirect_to: String,
}

impl AuthError {
    pub fn new(frontend_url: &str, code: &str) -> Self {
        let redirect_to = build_redirect_url(frontend_url, code);
        Self { redirect_to }
    }

    pub fn from_app(frontend_url: &str, err: AppError) -> Self {
        let code = match err {
            AppError::OidcLogin { .. } => "oidc_login_failed",
            AppError::OidcDiscovery { .. } => "oidc_discovery_failed",
            AppError::Reqwest { .. } => "network_error",
            AppError::DbConnection { .. } => "service_unavailable",
            _ => "auth_failed",
        };
        Self::new(frontend_url, code)
    }
}

impl IntoResponse for AuthError {
    fn into_response(self) -> Response {
        Redirect::to(&self.redirect_to).into_response()
    }
}

fn build_redirect_url(frontend_url: &str, code: &str) -> String {
    if let Ok(mut url) = Url::parse(frontend_url) {
        url.query_pairs_mut().append_pair("auth_error", code);
        return url.into();
    }

    if frontend_url.contains('?') {
        format!("{frontend_url}&auth_error={code}")
    } else {
        format!("{frontend_url}?auth_error={code}")
    }
}
