use axum::{Extension, Json, debug_handler, extract::Path};
use sea_orm::DatabaseConnection;
use utoipa_axum::routes;
use uuid::Uuid;

use crate::{
    api::{
        middleware::auth::CurrentUser,
        models::{CreateProduct, Product, UpdateProduct},
        routes::Router,
    },
    error::{ApiErrorResponses, ApiResult},
};

pub fn router() -> Router {
    Router::new()
        .routes(routes!(create_product_handler))
        .routes(routes!(get_product_handler))
        .routes(routes!(update_product_handler))
}

#[debug_handler]
#[utoipa::path(
    post,
    path = "/",
    request_body = CreateProduct,
    responses(
        (status = 200, description = "Product created", body = Product),
        ApiErrorResponses
    )
)]
pub async fn create_product_handler(
    _current_user: CurrentUser,
    Extension(_db): Extension<DatabaseConnection>,
    Json(_product): Json<CreateProduct>,
) -> ApiResult<Json<Product>> {
    Err(crate::error::AppError::Forbidden {
        reason: "Product routes are disabled until products are scoped to a household or user."
            .to_string(),
    }
    .into())
}

#[debug_handler]
#[utoipa::path(
    get,
    path = "/{product_id}",
    responses(
        (status = 200, description = "Product found", body = Product),
        ApiErrorResponses
    )
)]
pub async fn get_product_handler(
    _current_user: CurrentUser,
    Extension(_db): Extension<DatabaseConnection>,
    Path(_product_id): Path<Uuid>,
) -> ApiResult<Json<Product>> {
    Err(crate::error::AppError::Forbidden {
        reason: "Product routes are disabled until products are scoped to a household or user."
            .to_string(),
    }
    .into())
}

#[debug_handler]
#[utoipa::path(
    put,
    path = "/{product_id}",
    request_body = UpdateProduct,
    responses(
        (status = 200, description = "Product updated", body = Product),
        ApiErrorResponses
    )
)]
pub async fn update_product_handler(
    _current_user: CurrentUser,
    Extension(_db): Extension<DatabaseConnection>,
    Path(_product_id): Path<Uuid>,
    Json(_product): Json<UpdateProduct>,
) -> ApiResult<Json<Product>> {
    Err(crate::error::AppError::Forbidden {
        reason: "Product routes are disabled until products are scoped to a household or user."
            .to_string(),
    }
    .into())
}
