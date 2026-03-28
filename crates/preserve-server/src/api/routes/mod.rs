pub mod api;

type Router = utoipa_axum::router::OpenApiRouter<()>;

pub fn router() -> Router {
    Router::new().nest("/api", api::router())
}
