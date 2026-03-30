use crate::config::Config;

mod api;
pub(crate) mod config;
pub(crate) mod db;
pub(crate) mod error;
pub(crate) mod services;
pub(crate) mod workers;

#[tokio::main]
async fn main() -> color_eyre::Result<()> {
    color_eyre::install()?;

    dotenvy::dotenv().ok();
    let config = Config::load()?;

    init_tracing();

    let db = db::init(&config.database_url).await?;
    db.get_schema_registry("preserve_server::db::entities::*")
        .sync(&db)
        .await?;

    let handle = tokio::spawn(workers::cleanup_expired_sessions(db.clone()));

    api::serve(&db, &config).await?;

    handle.await?.ok();

    Ok(())
}

fn init_tracing() {
    tracing_subscriber::fmt::init();
}
