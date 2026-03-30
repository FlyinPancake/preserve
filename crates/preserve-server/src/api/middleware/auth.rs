use axum::{Extension, RequestPartsExt, extract::FromRequestParts, http::request::Parts};
use sea_orm::{DatabaseConnection, EntityTrait};
use tower_cookies::{Cookies, Key};

use crate::{
    db,
    error::AppError,
    services::{self, auth::AUTH_COOKIE_NAME},
};

#[derive(Debug, Clone)]
pub struct CurrentUser {
    pub user: db::user::Model,
}

impl<S> FromRequestParts<S> for CurrentUser
where
    S: Send + Sync,
{
    type Rejection = crate::error::ApiError;

    async fn from_request_parts(parts: &mut Parts, state: &S) -> Result<Self, Self::Rejection> {
        let Extension(db): Extension<DatabaseConnection> = parts
            .extract_with_state(state)
            .await
            .map_err(|_| AppError::AuthRequired {
                reason: "database connection missing from request".to_string(),
            })?;
        let cookies: Cookies =
            parts
                .extract_with_state(state)
                .await
                .map_err(|_| AppError::AuthRequired {
                    reason: "cookie jar missing from request".to_string(),
                })?;
        let Extension(key): Extension<Key> =
            parts
                .extract_with_state(state)
                .await
                .map_err(|_| AppError::AuthRequired {
                    reason: "cookie signing key missing from request".to_string(),
                })?;

        let auth_cookie = cookies
            .signed(&key)
            .get(AUTH_COOKIE_NAME)
            .ok_or_else(|| AppError::AuthRequired {
                reason: "missing or invalid auth cookie".to_string(),
            })?;
        let session_id = auth_cookie
            .value()
            .parse()
            .map_err(|_| AppError::AuthRequired {
                reason: "invalid auth cookie".to_string(),
            })?;

        let session = services::auth::get_auth_session(&db, session_id)
            .await?
            .ok_or_else(|| AppError::AuthRequired {
                reason: "auth session not found".to_string(),
            })?;

        if session.expires_at <= chrono::Utc::now() {
            services::auth::delete_auth_session(&db, session.id).await?;
            return Err(AppError::AuthRequired {
                reason: "auth session expired".to_string(),
            }
            .into());
        }

        let user = db::user::Entity::find_by_id(session.user_id)
            .one(&db)
            .await?
            .ok_or_else(|| AppError::AuthRequired {
                reason: "auth session user not found".to_string(),
            })?;

        Ok(Self { user })
    }
}
