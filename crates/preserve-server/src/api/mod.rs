use axum::{Extension, Json, routing::get};
use sea_orm::DatabaseConnection;
use utoipa::OpenApi;
use utoipa_scalar::{Scalar, Servable};

use crate::error::AppResult;

pub mod models;
pub mod routes;

#[derive(utoipa::OpenApi)]
#[openapi(components(responses()))]
struct Api;

pub async fn serve(db: &DatabaseConnection) -> AppResult<()> {
    let (router, api) = routes::router().split_for_parts();
    let api = Api::openapi().merge_from(api);
    let app = router
        .merge(Scalar::with_url("/docs", api.clone()))
        .route("/docs/openapi.json", get(async move || Json(api)))
        .layer(Extension::<DatabaseConnection>(db.clone()));

    let listener = tokio::net::TcpListener::bind("0.0.0.0:3000")
        .await
        .expect("failed to bind to 0.0.0.0:3000");

    axum::serve(
        listener,
        axum::ServiceExt::<axum::http::Request<axum::body::Body>>::into_make_service(app),
    )
    .await?;

    Ok(())
}
