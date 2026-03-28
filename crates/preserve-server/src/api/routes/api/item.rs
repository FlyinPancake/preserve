use axum::{Extension, Json, debug_handler, extract::Path};
use sea_orm::DatabaseConnection;
use utoipa_axum::routes;
use uuid::Uuid;

use crate::{
    api::{
        models::{CreateItem, Item, UpdateItem},
        routes::Router,
    },
    error::{ApiErrorResponses, ApiResult},
    services,
};

pub fn router() -> Router {
    Router::new()
        .routes(routes!(create_item_handler))
        .routes(routes!(get_item_handler))
        .routes(routes!(update_item_handler))
        .routes(routes!(delete_item_handler))
}

#[debug_handler]
#[utoipa::path(
    post,
    path = "/",
    request_body = CreateItem,
    responses(
        (status = 200, description = "Item created", body = Item),
        ApiErrorResponses
    )
)]
pub async fn create_item_handler(
    Extension(db): Extension<DatabaseConnection>,
    Json(item): Json<CreateItem>,
) -> ApiResult<Json<Item>> {
    services::item::create_item(&db, item)
        .await
        .map(Json)
        .map_err(Into::into)
}

#[debug_handler]
#[utoipa::path(
    get,
    path = "/{item_id}",
    responses(
        (status = 200, description = "Item found", body = Item),
        ApiErrorResponses
    )
)]
pub async fn get_item_handler(
    Extension(db): Extension<DatabaseConnection>,
    Path(item_id): Path<Uuid>,
) -> ApiResult<Json<Item>> {
    services::item::get_item_by_id(&db, item_id)
        .await
        .map(Json)
        .map_err(Into::into)
}

#[debug_handler]
#[utoipa::path(
    put,
    path = "/{item_id}",
    request_body = UpdateItem,
    responses(
        (status = 200, description = "Item updated", body = Item),
        ApiErrorResponses
    )
)]
pub async fn update_item_handler(
    Extension(db): Extension<DatabaseConnection>,
    Path(item_id): Path<Uuid>,
    Json(item): Json<UpdateItem>,
) -> ApiResult<Json<Item>> {
    services::item::update_item(&db, item_id, item)
        .await
        .map(Json)
        .map_err(Into::into)
}

// TODO return proper 204

/// Delete an item by its ID
#[debug_handler]
#[utoipa::path(
    delete,
    path = "/{item_id}",
    responses(
        (status = 200, description = "Item deleted"),
        ApiErrorResponses
    )
)]
pub async fn delete_item_handler(
    Extension(db): Extension<DatabaseConnection>,
    Path(item_id): Path<Uuid>,
) -> ApiResult<()> {
    services::item::delete_item(&db, item_id)
        .await
        .map_err(Into::into)
}
