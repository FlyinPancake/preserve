use axum::{Extension, Json, debug_handler, extract::Path};
use sea_orm::DatabaseConnection;
use utoipa_axum::routes;
use uuid::Uuid;

use crate::{
    api::{
        models::{CreateProduct, Product, UpdateProduct},
        routes::Router,
    },
    error::{ApiErrorResponses, ApiResult},
    services,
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
    Extension(db): Extension<DatabaseConnection>,
    Json(product): Json<CreateProduct>,
) -> ApiResult<Json<Product>> {
    services::product::create_product(&db, product)
        .await
        .map(Json)
        .map_err(Into::into)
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
    Extension(db): Extension<DatabaseConnection>,
    Path(product_id): Path<Uuid>,
) -> ApiResult<Json<Product>> {
    services::product::get_product_by_id(&db, product_id)
        .await
        .map(Json)
        .map_err(Into::into)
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
    Extension(db): Extension<DatabaseConnection>,
    Path(product_id): Path<Uuid>,
    Json(product): Json<UpdateProduct>,
) -> ApiResult<Json<Product>> {
    services::product::update_product(&db, product_id, product)
        .await
        .map(Json)
        .map_err(Into::into)
}
