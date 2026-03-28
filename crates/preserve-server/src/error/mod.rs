pub mod api;
pub mod app;

#[expect(unused_imports, reason = "Convenience re-export for crate consumers")]
pub use api::{ApiError, ApiErrorResponses, ApiResult};
pub use app::{AppError, AppResult, DbConstraint};
