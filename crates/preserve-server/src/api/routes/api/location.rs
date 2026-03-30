use axum::{Extension, Json, debug_handler, extract::Path};
use sea_orm::DatabaseConnection;
use utoipa_axum::routes;
use uuid::Uuid;

use crate::{
    api::{
        middleware::auth::CurrentUser,
        models::{CreateLocation, Item, Location, UpdateLocation},
        routes::Router,
    },
    error::{ApiErrorResponses, ApiResult},
    services,
};

pub fn router() -> Router {
    Router::new()
        .routes(routes!(create_location_handler))
        .routes(routes!(get_location_handler))
        .routes(routes!(update_location_handler))
        .routes(routes!(list_locations_handler))
        .routes(routes!(list_items_in_location_handler))
        .routes(routes!(delete_location_handler))
}

#[debug_handler]
#[utoipa::path(
    post,
    path = "/",
    request_body = CreateLocation,
    responses(
        (status = 200, description = "Location created", body = Location),
        ApiErrorResponses
    )
)]
pub async fn create_location_handler(
    _current_user: CurrentUser,
    Extension(_db): Extension<DatabaseConnection>,
    Json(_location): Json<CreateLocation>,
) -> ApiResult<Json<Location>> {
    Err(crate::error::AppError::Forbidden {
        reason: "Create locations through a household-scoped route.".to_string(),
    }
    .into())
}

#[debug_handler]
#[utoipa::path(
    get,
    path = "/{location_id}",
    responses(
        (status = 200, description = "Location found", body = Location),
        ApiErrorResponses
    )
)]
pub async fn get_location_handler(
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
    Path(location_id): Path<Uuid>,
) -> ApiResult<Json<Location>> {
    services::authz::require_location_access(&db, current_user.user.id, location_id).await?;
    services::location::get_location_by_id(&db, location_id)
        .await
        .map(Json)
        .map_err(Into::into)
}

#[debug_handler]
#[utoipa::path(
    put,
    path = "/{location_id}",
    request_body = UpdateLocation,
    responses(
        (status = 200, description = "Location updated", body = Location),
        ApiErrorResponses
    )
)]
/// Update an existing location
pub async fn update_location_handler(
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
    Path(location_id): Path<Uuid>,
    Json(location): Json<UpdateLocation>,
) -> ApiResult<Json<Location>> {
    services::authz::require_location_access(&db, current_user.user.id, location_id).await?;
    services::location::update_location(&db, location_id, location)
        .await
        .map(Json)
        .map_err(Into::into)
}

/// Delete a location
#[debug_handler]
#[utoipa::path(
    delete,
    path = "/{location_id}",
    responses(
        (status = 204, description = "Location deleted"),
        ApiErrorResponses
    )
)]
pub async fn delete_location_handler(
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
    Path(location_id): Path<Uuid>,
) -> ApiResult<()> {
    services::authz::require_location_access(&db, current_user.user.id, location_id).await?;
    services::location::delete_location(&db, location_id)
        .await
        .map_err(Into::into)
}

/// List all locations
#[debug_handler]
#[utoipa::path(
    get,
    path = "/",
    responses(
        (status = 200, description = "Locations found", body = [Location]),
        ApiErrorResponses
    )
)]
pub async fn list_locations_handler(
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
) -> ApiResult<Json<Vec<Location>>> {
    let households =
        services::user_household::list_user_households(&db, current_user.user.id).await?;
    let mut locations = Vec::new();

    for household in households {
        locations.extend(
            services::household_location::list_locations_for_household(&db, household.id).await?,
        );
    }

    locations.sort_by_key(|location| location.id);
    locations.dedup_by_key(|location| location.id);

    Ok(Json(locations))
}

/// List items in a location
#[debug_handler]
#[utoipa::path(
    get,
    path = "/{location_id}/items",
    responses(
        (status = 200, description = "Items found", body = [Item]),
        ApiErrorResponses
    )
)]
pub async fn list_items_in_location_handler(
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
    Path(location_id): Path<Uuid>,
) -> ApiResult<Json<Vec<Item>>> {
    services::authz::require_location_access(&db, current_user.user.id, location_id).await?;
    services::item::get_items_by_location_id(&db, location_id)
        .await
        .map(Json)
        .map_err(Into::into)
}
