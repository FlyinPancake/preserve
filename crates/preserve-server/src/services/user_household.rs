use sea_orm::{ActiveModelTrait, EntityLoaderTrait, EntityTrait, IntoActiveModel, PaginatorTrait};
use uuid::Uuid;

use crate::{
    api::models::Household,
    db,
    error::{AppError, AppResult},
};

pub async fn link_user_to_household(
    db: &sea_orm::DatabaseConnection,
    household_id: Uuid,
    user_id: Uuid,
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

    if db::user::Entity::find_by_id(user_id).count(db).await? != 1 {
        return Err(AppError::DbRecordNotFound {
            record: "user".to_string(),
            source: None,
        });
    }

    db::user_household::Model {
        user_id,
        household_id,
    }
    .into_active_model()
    .insert(db)
    .await?;

    Ok(())
}

pub async fn unlink_user_from_household(
    db: &sea_orm::DatabaseConnection,
    household_id: Uuid,
    user_id: Uuid,
) -> AppResult<()> {
    db::user_household::Entity::delete_by_id((household_id, user_id))
        .exec(db)
        .await?;

    Ok(())
}

pub async fn list_user_households(
    db: &sea_orm::DatabaseConnection,
    user_id: Uuid,
) -> AppResult<Vec<Household>> {
    let user = db::user::Entity::load()
        .filter_by_id(user_id)
        .with(db::household::Entity)
        .one(db)
        .await?
        .ok_or_else(|| AppError::DbRecordNotFound {
            record: "user".to_string(),
            source: None,
        })?;

    Ok(user.households.into_iter().map(Into::into).collect())
}
