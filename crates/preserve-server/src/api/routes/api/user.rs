use axum::{Extension, Json, debug_handler, extract::Path};
use sea_orm::DatabaseConnection;
use utoipa_axum::routes;
use uuid::Uuid;

use crate::{
    api::{
        middleware::auth::CurrentUser,
        models::{CreateUser, Household, UpdateUser, User},
        routes::Router,
    },
    error::{ApiErrorResponses, ApiResult},
    services,
};

pub fn router() -> Router {
    Router::new()
        .routes(routes!(get_current_user_handler))
        .routes(routes!(create_user_handler))
        .routes(routes!(get_user_handler))
        .routes(routes!(find_user_username))
        .routes(routes!(update_user_handler))
        .routes(routes!(list_user_households_handler))
}

#[debug_handler]
#[utoipa::path(
    get,
    path = "/me",
    security(
        ("auth_cookie" = [])
    ),
    responses(
        (status = 200, description = "Current authenticated user", body = User),
        ApiErrorResponses
    )
)]
/// Get the current authenticated user
pub async fn get_current_user_handler(current_user: CurrentUser) -> ApiResult<Json<User>> {
    Ok(Json(current_user.user.into()))
}

#[debug_handler]
#[utoipa::path(
    post,
    path = "/",
    request_body = CreateUser,
    responses(
        (status = 200, description = "User created", body = User),
        ApiErrorResponses
    )
)]
/// Create a new user
pub async fn create_user_handler(
    _current_user: CurrentUser,
    Extension(_db): Extension<DatabaseConnection>,
    Json(_user): Json<CreateUser>,
) -> ApiResult<Json<User>> {
    Err(crate::error::AppError::Forbidden {
        reason: "Users are provisioned through OIDC login.".to_string(),
    }
    .into())
}

#[debug_handler]
#[utoipa::path(
    get,
    path = "/{user_id}",
    responses(
        (status = 200, description = "User found", body = User),
        ApiErrorResponses
    )
)]
/// Get a user by id
pub async fn get_user_handler(
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
    Path(user_id): Path<Uuid>,
) -> ApiResult<Json<User>> {
    services::authz::require_current_user(current_user.user.id, user_id)?;
    services::user::get_user_by_id(&db, user_id)
        .await
        .map(Json)
        .map_err(Into::into)
}

#[debug_handler]
#[utoipa::path(
    get,
    path = "/username/{username}",
    responses(
        (status = 200, description = "User", body = User),
        ApiErrorResponses
    )
)]
/// Find a user by username
pub async fn find_user_username(
    current_user: CurrentUser,
    Extension(_db): Extension<DatabaseConnection>,
    Path(username): Path<String>,
) -> ApiResult<Json<User>> {
    if current_user.user.username != username {
        return Err(crate::error::AppError::Forbidden {
            reason: "You can only look up your own user record.".to_string(),
        }
        .into());
    }

    Ok(Json(current_user.user.into()))
}

#[debug_handler]
#[utoipa::path(
    put,
    path = "/{user_id}",
    request_body = UpdateUser,
    responses(
        (status = 200, description = "User updated", body = User),
        ApiErrorResponses
    )
)]
/// Update a user
pub async fn update_user_handler(
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
    Path(user_id): Path<Uuid>,
    Json(user): Json<UpdateUser>,
) -> ApiResult<Json<User>> {
    services::authz::require_current_user(current_user.user.id, user_id)?;
    services::user::update_user(&db, user_id, user)
        .await
        .map(Json)
        .map_err(Into::into)
}

/// List all households for a user
#[debug_handler]
#[utoipa::path(
    get,
    path = "/{user_id}/households",
    responses(
        (status = 200, description = "Households found", body = [Household]),
        ApiErrorResponses
    )
)]
pub async fn list_user_households_handler(
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
    Path(user_id): Path<Uuid>,
) -> ApiResult<Json<Vec<Household>>> {
    services::authz::require_current_user(current_user.user.id, user_id)?;
    services::user_household::list_user_households(&db, user_id)
        .await
        .map(Json)
        .map_err(Into::into)
}
