use sea_orm::{ColumnTrait, DatabaseConnection, EntityTrait, PaginatorTrait, QueryFilter};
use uuid::Uuid;

use crate::{
    db,
    error::{AppError, AppResult},
};

pub fn require_current_user(current_user_id: Uuid, target_user_id: Uuid) -> AppResult<()> {
    if current_user_id == target_user_id {
        return Ok(());
    }

    Err(AppError::Forbidden {
        reason: "You can only access your own user record.".to_string(),
    })
}

pub async fn require_household_access(
    db: &DatabaseConnection,
    user_id: Uuid,
    household_id: Uuid,
) -> AppResult<()> {
    let is_member = db::user_household::Entity::find_by_id((user_id, household_id))
        .count(db)
        .await?
        == 1;

    if is_member {
        return Ok(());
    }

    Err(AppError::Forbidden {
        reason: "You do not have access to this household.".to_string(),
    })
}

pub async fn require_location_access(
    db: &DatabaseConnection,
    user_id: Uuid,
    location_id: Uuid,
) -> AppResult<()> {
    let household_ids = db::household_location::Entity::find()
        .filter(db::household_location::Column::LocationId.eq(location_id))
        .all(db)
        .await?;

    if household_ids.is_empty() {
        return Err(AppError::Forbidden {
            reason: "You do not have access to this location.".to_string(),
        });
    }

    for link in household_ids {
        if db::user_household::Entity::find_by_id((user_id, link.household_id))
            .count(db)
            .await?
            == 1
        {
            return Ok(());
        }
    }

    Err(AppError::Forbidden {
        reason: "You do not have access to this location.".to_string(),
    })
}

pub async fn require_item_access(
    db: &DatabaseConnection,
    user_id: Uuid,
    item_id: Uuid,
) -> AppResult<db::item::Model> {
    let item = db::item::Entity::find_by_id(item_id)
        .one(db)
        .await?
        .ok_or_else(|| AppError::DbRecordNotFound {
            record: "item".to_string(),
            source: None,
        })?;

    require_location_access(db, user_id, item.location_id).await?;

    Ok(item)
}
