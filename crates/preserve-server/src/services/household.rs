use sea_orm::{
    ActiveModelTrait, ActiveValue::Set, DatabaseConnection, EntityTrait, IntoActiveModel,
    TransactionTrait,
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
    user_id: Uuid,
    household: CreateHousehold,
) -> AppResult<Household> {
    tracing::info!(create_household = ?household, "creating household");
    let tx = db.begin().await?;
    let model = db::household::ActiveModel {
        name: Set(household.name),
        ..Default::default()
    };
    let model = model.insert(&tx).await?;
    db::user_household::Model {
        user_id,
        household_id: model.id,
    }
    .into_active_model()
    .insert(&tx)
    .await?;
    tx.commit().await?;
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
