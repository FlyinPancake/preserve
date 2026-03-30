use axum::{Extension, Json, debug_handler, extract::Path};
use sea_orm::DatabaseConnection;
use utoipa_axum::routes;
use uuid::Uuid;

use crate::{
    api::{
        middleware::auth::CurrentUser,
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
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
    Json(mut item): Json<CreateItem>,
) -> ApiResult<Json<Item>> {
    services::authz::require_location_access(&db, current_user.user.id, item.location_id).await?;
    item.added_by_user_id = Some(current_user.user.id);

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
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
    Path(item_id): Path<Uuid>,
) -> ApiResult<Json<Item>> {
    services::authz::require_item_access(&db, current_user.user.id, item_id)
        .await
        .map(Into::into)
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
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
    Path(item_id): Path<Uuid>,
    Json(mut item): Json<UpdateItem>,
) -> ApiResult<Json<Item>> {
    let existing = services::authz::require_item_access(&db, current_user.user.id, item_id).await?;
    if let Some(location_id) = item.location_id {
        services::authz::require_location_access(&db, current_user.user.id, location_id).await?;
    } else {
        services::authz::require_location_access(&db, current_user.user.id, existing.location_id)
            .await?;
    }
    item.added_by_user_id = Some(current_user.user.id);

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
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
    Path(item_id): Path<Uuid>,
) -> ApiResult<()> {
    services::authz::require_item_access(&db, current_user.user.id, item_id).await?;
    services::item::delete_item(&db, item_id)
        .await
        .map_err(Into::into)
}
