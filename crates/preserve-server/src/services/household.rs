use sea_orm::{
    ActiveModelTrait, ActiveValue::Set, DatabaseConnection, EntityTrait, IntoActiveModel,
};
use uuid::Uuid;

use crate::{
    api::models::{CreateHousehold, Household, UpdateHousehold},
    db,
    error::{AppError, AppResult},
};

impl From<db::household::Model> for Household {
    fn from(model: db::household::Model) -> Self {
        Self {
            id: model.id,
            name: model.name,
            created_at: model.created_at,
            updated_at: model.updated_at,
        }
    }
}

impl From<db::household::ModelEx> for Household {
    fn from(model: db::household::ModelEx) -> Self {
        db::household::Model::from(model).into()
    }
}

pub async fn create_household(
    db: &DatabaseConnection,
    household: CreateHousehold,
) -> AppResult<Household> {
    tracing::info!(create_household = ?household, "creating household");
    let model = db::household::ActiveModel {
        name: Set(household.name),
        ..Default::default()
    };
    let model = model.insert(db).await?;
    tracing::debug!(household = ?model, "household created");

    Ok(model.into())
}

pub async fn get_household_by_id(
    db: &DatabaseConnection,
    household_id: Uuid,
) -> AppResult<Household> {
    db::household::Entity::find_by_id(household_id)
        .one(db)
        .await?
        .ok_or_else(|| AppError::DbRecordNotFound {
            record: "household".into(),
            source: None,
        })
        .map(Into::into)
}

pub async fn update_household(
    db: &DatabaseConnection,
    household_id: Uuid,
    UpdateHousehold { name }: UpdateHousehold,
) -> AppResult<Household> {
    let mut model = db::household::Entity::find_by_id(household_id)
        .one(db)
        .await?
        .ok_or_else(|| AppError::DbRecordNotFound {
            record: "household".to_string(),
            source: None,
        })?
        .into_active_model();

    model.name = Set(name);

    let model = model.update(db).await?;

    Ok(model.into())
}

pub async fn list_households(db: &DatabaseConnection) -> AppResult<Vec<Household>> {
    Ok(db::household::Entity::find()
        .all(db)
        .await?
        .into_iter()
        .map(Into::into)
        .collect())
}
