use sea_orm::{DatabaseConnection, DbErr};

pub mod entities;

pub use entities::*;

pub async fn init(db_url: &str) -> Result<DatabaseConnection, DbErr> {
    let mut opts = sea_orm::ConnectOptions::new(db_url);

    opts.sqlx_logging(false);

    let db = sea_orm::Database::connect(opts).await?;

    Ok(db)
}
