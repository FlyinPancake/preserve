pub mod household;
pub mod item;
pub mod location;
pub mod product;
pub mod user;

use crate::api::routes::Router;

pub fn router() -> Router {
    Router::new()
        .nest("/household", household::router())
        .nest("/item", item::router())
        .nest("/location", location::router())
        .nest("/product", product::router())
        .nest("/user", user::router())
}
