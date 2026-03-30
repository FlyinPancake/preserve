pub mod api;
pub mod auth;

type Router = utoipa_axum::router::OpenApiRouter<()>;

pub fn router() -> Router {
    Router::new()
        .nest("/api", api::router())
        .nest("/auth", auth::router())
}
