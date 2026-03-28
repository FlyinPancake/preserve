use sea_orm::{ActiveModelTrait, EntityTrait, IntoActiveModel, PaginatorTrait};
use uuid::Uuid;

use crate::{
    db,
    error::{AppError, AppResult},
};

pub async fn link_location_to_item(
    db: &sea_orm::DatabaseConnection,
    item_id: Uuid,
    location_id: Uuid,
) -> AppResult<()> {
    if db::item::Entity::find_by_id(item_id).count(db).await? != 1 {
        return Err(AppError::DbRecordNotFound {
            record: "item".to_string(),
            source: None,
        });
    }

    if db::location::Entity::find_by_id(location_id)
        .count(db)
        .await?
        != 1
    {
        return Err(AppError::DbRecordNotFound {
            record: "location".to_string(),
            source: None,
        });
    }

    db::item_location::Model {
        item_id,
        location_id,
    }
    .into_active_model()
    .insert(db)
    .await?;

    Ok(())
}

pub async fn unlink_location_from_item(
    db: &sea_orm::DatabaseConnection,
    item_id: Uuid,
    location_id: Uuid,
) -> AppResult<()> {
    db::item_location::Entity::delete_by_id((item_id, location_id))
        .exec(db)
        .await?;

    Ok(())
}
