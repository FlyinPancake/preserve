use axum::{Extension, Json, debug_handler, extract::Path};
use sea_orm::DatabaseConnection;
use utoipa_axum::routes;
use uuid::Uuid;

use crate::{
    api::{
        models::{CreateLocation, Location, UpdateLocation},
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
    Extension(db): Extension<DatabaseConnection>,
    Json(location): Json<CreateLocation>,
) -> ApiResult<Json<Location>> {
    services::location::create_location(&db, location)
        .await
        .map(Json)
        .map_err(Into::into)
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
    Extension(db): Extension<DatabaseConnection>,
    Path(location_id): Path<Uuid>,
) -> ApiResult<Json<Location>> {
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
pub async fn update_location_handler(
    Extension(db): Extension<DatabaseConnection>,
    Path(location_id): Path<Uuid>,
    Json(location): Json<UpdateLocation>,
) -> ApiResult<Json<Location>> {
    services::location::update_location(&db, location_id, location)
        .await
        .map(Json)
        .map_err(Into::into)
}
