use axum::{Extension, Json, debug_handler, extract::Path};
use sea_orm::DatabaseConnection;
use utoipa_axum::routes;
use uuid::Uuid;

use crate::{
    api::{
        middleware::auth::CurrentUser,
        models::{CreateHousehold, CreateLocation, Household, Location, UpdateHousehold},
        routes::Router,
    },
    error::{ApiErrorResponses, ApiResult},
    services,
};

pub fn router() -> Router {
    Router::new()
        .routes(routes!(create_household_handler))
        .routes(routes!(list_households_handler))
        .routes(routes!(get_household_handler))
        .routes(routes!(update_household_handler))
        .routes(routes!(create_location_for_household_handler))
        .routes(routes!(link_location_to_household_handler))
        .routes(routes!(unlink_location_from_household_handler))
        .routes(routes!(link_user_to_household_handler))
        .routes(routes!(unlink_user_from_household_handler))
        .routes(routes!(list_locations_for_household_handler))
}

#[debug_handler]
#[utoipa::path(
    post,
    path = "/",
    request_body = CreateHousehold,
    responses(
        (status = 200, description = "Household created", body = Household),
        ApiErrorResponses
    )
)]
pub async fn create_household_handler(
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
    Json(household): Json<CreateHousehold>,
) -> ApiResult<Json<Household>> {
    services::household::create_household(&db, current_user.user.id, household)
        .await
        .map(Json)
        .map_err(Into::into)
}

/// List all households
#[debug_handler]
#[utoipa::path(
    get,
    path = "/",
    responses(
        (status = 200, description = "Households found", body = [Household]),
        ApiErrorResponses
    )
)]
pub async fn list_households_handler(
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
) -> ApiResult<Json<Vec<Household>>> {
    services::user_household::list_user_households(&db, current_user.user.id)
        .await
        .map(Json)
        .map_err(Into::into)
}

#[debug_handler]
#[utoipa::path(
    get,
    path = "/{household_id}",
    responses(
        (status = 200, description = "Household found", body = Household),
        ApiErrorResponses
    )
)]
pub async fn get_household_handler(
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
    Path(household_id): Path<Uuid>,
) -> ApiResult<Json<Household>> {
    services::authz::require_household_access(&db, current_user.user.id, household_id).await?;
    services::household::get_household_by_id(&db, household_id)
        .await
        .map(Json)
        .map_err(Into::into)
}

#[debug_handler]
#[utoipa::path(
    put,
    path = "/{household_id}",
    request_body = UpdateHousehold,
    responses(
        (status = 200, description = "Household updated", body = Household),
        ApiErrorResponses
    )
)]
pub async fn update_household_handler(
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
    Path(household_id): Path<Uuid>,
    Json(household): Json<UpdateHousehold>,
) -> ApiResult<Json<Household>> {
    services::authz::require_household_access(&db, current_user.user.id, household_id).await?;
    services::household::update_household(&db, household_id, household)
        .await
        .map(Json)
        .map_err(Into::into)
}

/// Create a location for a household
#[debug_handler]
#[utoipa::path(
    post,
    path = "/{household_id}/locations",
    request_body = CreateLocation,
    responses(
        (status = 200, description = "Location created for household", body = Location),
        ApiErrorResponses
    )
)]
pub async fn create_location_for_household_handler(
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
    Path(household_id): Path<Uuid>,
    Json(location): Json<CreateLocation>,
) -> ApiResult<Json<Location>> {
    services::authz::require_household_access(&db, current_user.user.id, household_id).await?;
    services::location::create_location_for_household(&db, household_id, location)
        .await
        .map(Json)
        .map_err(Into::into)
}

/// Link location to household
#[debug_handler]
#[utoipa::path(
    post,
    path = "/{household_id}/locations/{location_id}",
    responses(
        (status = 200, description = "Location linked to household"),
        ApiErrorResponses
    )
)]
pub async fn link_location_to_household_handler(
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
    Path((household_id, location_id)): Path<(Uuid, Uuid)>,
) -> ApiResult<()> {
    services::authz::require_household_access(&db, current_user.user.id, household_id).await?;
    services::household_location::link_location_to_household(&db, household_id, location_id)
        .await
        .map_err(Into::into)
}

/// Unlink location from household
#[debug_handler]
#[utoipa::path(
    delete,
    path = "/{household_id}/locations/{location_id}",
    responses(
        (status = 200, description = "Location unlinked from household"),
        ApiErrorResponses
    )
)]
pub async fn unlink_location_from_household_handler(
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
    Path((household_id, location_id)): Path<(Uuid, Uuid)>,
) -> ApiResult<()> {
    services::authz::require_household_access(&db, current_user.user.id, household_id).await?;
    services::household_location::unlink_location_from_household(&db, household_id, location_id)
        .await
        .map_err(Into::into)
}

/// Link user to household
#[debug_handler]
#[utoipa::path(
    post,
    path = "/{household_id}/users/{user_id}",
    responses(
        (status = 200, description = "User linked to household"),
        ApiErrorResponses
    )
)]
pub async fn link_user_to_household_handler(
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
    Path((household_id, user_id)): Path<(Uuid, Uuid)>,
) -> ApiResult<()> {
    services::authz::require_household_access(&db, current_user.user.id, household_id).await?;
    services::authz::require_current_user(current_user.user.id, user_id)?;
    services::user_household::link_user_to_household(&db, household_id, user_id)
        .await
        .map_err(Into::into)
}

/// Unlink user from household
#[debug_handler]
#[utoipa::path(
    delete,
    path = "/{household_id}/users/{user_id}",
    responses(
        (status = 200, description = "User unlinked from household"),
        ApiErrorResponses
    )
)]
pub async fn unlink_user_from_household_handler(
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
    Path((household_id, user_id)): Path<(Uuid, Uuid)>,
) -> ApiResult<()> {
    services::authz::require_household_access(&db, current_user.user.id, household_id).await?;
    services::authz::require_current_user(current_user.user.id, user_id)?;
    services::user_household::unlink_user_from_household(&db, household_id, user_id)
        .await
        .map_err(Into::into)
}

/// List locations for a household
#[debug_handler]
#[utoipa::path(
    get,
    path = "/{household_id}/locations",
    responses(
        (status = 200, description = "Locations listed for household", body = [Location]),
        ApiErrorResponses
    )
)]
pub async fn list_locations_for_household_handler(
    current_user: CurrentUser,
    Extension(db): Extension<DatabaseConnection>,
    Path(household_id): Path<Uuid>,
) -> ApiResult<Json<Vec<Location>>> {
    services::authz::require_household_access(&db, current_user.user.id, household_id).await?;
    services::household_location::list_locations_for_household(&db, household_id)
        .await
        .map(Json)
        .map_err(Into::into)
}
