use sea_orm::{ActiveModelTrait, EntityTrait, IntoActiveModel, PaginatorTrait};
use uuid::Uuid;

use crate::{
    db,
    error::{AppError, AppResult},
};

pub async fn link_location_to_household(
    db: &sea_orm::DatabaseConnection,
    household_id: Uuid,
    location_id: Uuid,
) -> AppResult<()> {
    if db::household::Entity::find_by_id(household_id)
        .count(db)
        .await?
        != 1
    {
        return Err(AppError::DbRecordNotFound {
            record: "household".to_string(),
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

    db::household_location::Model {
        household_id,
        location_id,
    }
    .into_active_model()
    .insert(db)
    .await?;

    Ok(())
}

pub async fn unlink_location_from_household(
    db: &sea_orm::DatabaseConnection,
    household_id: Uuid,
    location_id: Uuid,
) -> AppResult<()> {
    db::household_location::Entity::delete_by_id((household_id, location_id))
        .exec(db)
        .await?;

    Ok(())
}
