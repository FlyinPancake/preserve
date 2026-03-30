use std::fmt;

use sea_orm::{DbErr, SqlErr};
use thiserror::Error;

pub type AppResult<T> = Result<T, AppError>;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DbConstraint {
    Unique,
    ForeignKey,
}

impl fmt::Display for DbConstraint {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Unique => f.write_str("unique"),
            Self::ForeignKey => f.write_str("foreign_key"),
        }
    }
}

#[derive(Error, Debug)]
pub enum AppError {
    #[error(transparent)]
    DbGeneric(DbErr),
    #[error("database constraint violation ({kind})")]
    DbConstraint {
        kind: DbConstraint,
        #[source]
        source: DbErr,
    },
    #[error("{record} not found in db")]
    DbRecordNotFound {
        record: String,
        #[source]
        source: Option<DbErr>,
    },
    #[error("database connection error")]
    DbConnection {
        #[source]
        source: DbErr,
    },
    #[error("database access denied: cannot perform `{permission}` on `{resource}`")]
    DbAccessDenied {
        permission: String,
        resource: String,
        #[source]
        source: DbErr,
    },
    #[error("authentication required: {reason}")]
    AuthRequired { reason: String },
    #[error("forbidden: {reason}")]
    Forbidden { reason: String },
    #[error("io error")]
    Io {
        #[from]
        source: std::io::Error,
    },
    #[error("reqwest error: {source}")]
    Reqwest {
        #[from]
        source: reqwest::Error,
    },
    #[error("oidc discovery error")]
    OidcDiscovery {
        #[source]
        source: Box<dyn std::error::Error + Send + Sync>,
    },
    #[error("oidc login error: {reason}")]
    OidcLogin { reason: String },
}

impl From<DbErr> for AppError {
    fn from(err: DbErr) -> Self {
        if let Some(sql_err) = err.sql_err() {
            return match sql_err {
                SqlErr::UniqueConstraintViolation(_) => Self::DbConstraint {
                    kind: DbConstraint::Unique,
                    source: err,
                },
                SqlErr::ForeignKeyConstraintViolation(_) => Self::DbConstraint {
                    kind: DbConstraint::ForeignKey,
                    source: err,
                },
                _ => Self::DbGeneric(err),
            };
        }

        match &err {
            DbErr::RecordNotFound(record) => Self::DbRecordNotFound {
                record: record.clone(),
                source: Some(err),
            },
            DbErr::ConnectionAcquire(_) | DbErr::Conn(_) | DbErr::MutexPoisonError => {
                Self::DbConnection { source: err }
            }
            DbErr::AccessDenied {
                permission,
                resource,
            } => Self::DbAccessDenied {
                permission: permission.clone(),
                resource: resource.clone(),
                source: err,
            },
            _ => Self::DbGeneric(err),
        }
    }
}
