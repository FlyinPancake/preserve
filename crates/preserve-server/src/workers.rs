use sea_orm::DatabaseConnection;

use crate::{error::AppResult, services};

pub async fn cleanup_expired_sessions(db: DatabaseConnection) -> AppResult<()> {
    loop {
        services::auth::delete_expired_sessions(&db)
            .await
            .unwrap_or_default();

        tokio::time::sleep(std::time::Duration::from_mins(5)).await
    }
}
