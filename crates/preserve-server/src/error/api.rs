use axum::{
    http::{StatusCode, Uri},
    response::{IntoResponse, Response as AxumResponse},
};
use problem_details::ProblemDetails;
use sea_orm::DbErr;
use thiserror::Error;
use utoipa::{
    IntoResponses, PartialSchema, ToResponse,
    openapi::{
        Content, RefOr,
        response::{Response as OpenApiResponse, ResponseBuilder},
    },
};

use super::{AppError, DbConstraint};

pub type ApiResult<T> = Result<T, ApiError>;

#[derive(Debug, Error)]
#[error(transparent)]
pub struct ApiError(#[from] pub AppError);

#[expect(dead_code, reason = "Used only for utoipa OpenAPI response generation")]
#[derive(IntoResponses)]
pub enum ApiErrorResponses {
    #[response(
        status = 403,
        description = "Database access denied",
        content_type = "application/problem+json"
    )]
    AccessDenied(#[to_schema] ProblemDetails),
    #[response(
        status = 404,
        description = "Record not found",
        content_type = "application/problem+json"
    )]
    RecordNotFound(#[to_schema] ProblemDetails),
    #[response(
        status = 409,
        description = "Database constraint violation",
        content_type = "application/problem+json"
    )]
    ConstraintViolation(#[to_schema] ProblemDetails),
    #[response(
        status = 500,
        description = "Unexpected database or IO error",
        content_type = "application/problem+json"
    )]
    Internal(#[to_schema] ProblemDetails),
    #[response(
        status = 503,
        description = "Database unavailable",
        content_type = "application/problem+json"
    )]
    Unavailable(#[to_schema] ProblemDetails),
}

impl ApiError {
    fn status_code(&self) -> StatusCode {
        match &self.0 {
            AppError::DbGeneric(_) | AppError::Io { .. } => StatusCode::INTERNAL_SERVER_ERROR,
            AppError::DbConstraint { .. } => StatusCode::CONFLICT,
            AppError::DbRecordNotFound { .. } => StatusCode::NOT_FOUND,
            AppError::DbConnection { .. } => StatusCode::SERVICE_UNAVAILABLE,
            AppError::DbAccessDenied { .. } => StatusCode::FORBIDDEN,
        }
    }

    fn problem_details(&self) -> ProblemDetails {
        match &self.0 {
            AppError::DbGeneric(_) => ProblemDetails::from_status_code(self.status_code())
                .with_type(Uri::from_static("/problems/database/error"))
                .with_title("Database error")
                .with_detail("An unexpected database error occurred."),
            AppError::DbConstraint { kind, .. } => {
                ProblemDetails::from_status_code(self.status_code())
                    .with_type(match kind {
                        DbConstraint::Unique => {
                            Uri::from_static("/problems/database/unique-constraint")
                        }
                        DbConstraint::ForeignKey => {
                            Uri::from_static("/problems/database/foreign-key-constraint")
                        }
                    })
                    .with_title(match kind {
                        DbConstraint::Unique => "Unique constraint violation",
                        DbConstraint::ForeignKey => "Foreign key constraint violation",
                    })
                    .with_detail(match kind {
                        DbConstraint::Unique => "The operation conflicts with an existing record.",
                        DbConstraint::ForeignKey => {
                            "The operation violates a required database relationship."
                        }
                    })
            }
            AppError::DbRecordNotFound { record, .. } => {
                ProblemDetails::from_status_code(self.status_code())
                    .with_type(Uri::from_static("/problems/database/not-found"))
                    .with_title("Record not found")
                    .with_detail(format!("{record} was not found in the database."))
            }
            AppError::DbConnection { .. } => ProblemDetails::from_status_code(self.status_code())
                .with_type(Uri::from_static("/problems/database/unavailable"))
                .with_title("Database unavailable")
                .with_detail("The database connection is currently unavailable."),
            AppError::DbAccessDenied {
                permission,
                resource,
                ..
            } => ProblemDetails::from_status_code(self.status_code())
                .with_type(Uri::from_static("/problems/database/access-denied"))
                .with_title("Database access denied")
                .with_detail(format!("Cannot perform `{permission}` on `{resource}`.")),
            AppError::Io { source } => ProblemDetails::from_status_code(self.status_code())
                .with_type(Uri::from_static("/problems/io"))
                .with_title("IO error")
                .with_detail(format!("{source}")),
        }
    }
}

impl From<DbErr> for ApiError {
    fn from(err: DbErr) -> Self {
        AppError::from(err).into()
    }
}

impl From<std::io::Error> for ApiError {
    fn from(err: std::io::Error) -> Self {
        AppError::from(err).into()
    }
}

impl IntoResponse for ApiError {
    fn into_response(self) -> AxumResponse {
        self.problem_details().into_response()
    }
}

impl<'__r> ToResponse<'__r> for ApiError {
    fn response() -> (&'__r str, RefOr<OpenApiResponse>) {
        ("ApiError", problem_response())
    }
}

fn problem_response() -> RefOr<OpenApiResponse> {
    ResponseBuilder::new()
        .content(
            "application/problem+json",
            Content::new(Some(ProblemDetails::<()>::schema())),
        )
        .build()
        .into()
}
