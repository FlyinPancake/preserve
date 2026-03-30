use sea_orm::{
    ActiveModelTrait, ActiveValue::Set, DatabaseConnection, EntityTrait, IntoActiveModel,
    TransactionTrait,
};
use uuid::Uuid;

use crate::{
    api::models::{CreateLocation, Location, UpdateLocation},
    db,
    error::{AppError, AppResult},
};

impl From<db::location::Model> for Location {
    fn from(model: db::location::Model) -> Self {
        Self {
            id: model.id,
            name: model.name,
            color: model.color,
            icon_name: model.icon_name,
            created_at: model.created_at,
            updated_at: model.updated_at,
        }
    }
}

impl From<db::location::ModelEx> for Location {
    fn from(model: db::location::ModelEx) -> Self {
        db::location::Model::from(model).into()
    }
}

pub async fn create_location_for_household(
    db: &DatabaseConnection,
    household_id: Uuid,
    location: CreateLocation,
) -> AppResult<Location> {
    tracing::info!(household_id = %household_id, create_location = ?location, "creating location for household");
    let tx = db.begin().await?;
    let CreateLocation {
        name,
        color,
        icon_name,
    } = location;

    let model = db::location::ActiveModel {
        name: Set(name),
        color: Set(color),
        icon_name: Set(icon_name),
        ..Default::default()
    }
    .insert(&tx)
    .await?;

    db::household_location::Model {
        household_id,
        location_id: model.id,
    }
    .into_active_model()
    .insert(&tx)
    .await?;

    tx.commit().await?;

    Ok(model.into())
}

pub async fn get_location_by_id(db: &DatabaseConnection, location_id: Uuid) -> AppResult<Location> {
    db::location::Entity::find_by_id(location_id)
        .one(db)
        .await?
        .ok_or_else(|| AppError::DbRecordNotFound {
            record: "location".into(),
            source: None,
        })
        .map(Into::into)
}

pub async fn update_location(
    db: &DatabaseConnection,
    location_id: Uuid,
    UpdateLocation {
        name,
        color,
        icon_name,
    }: UpdateLocation,
) -> AppResult<Location> {
    let model = db::location::Entity::find_by_id(location_id)
        .one(db)
        .await?
        .ok_or_else(|| AppError::DbRecordNotFound {
            record: "location".to_string(),
            source: None,
        })?
        .into_active_model()
        .into_ex();

    let model = model
        .set_name(name)
        .set_color(color)
        .set_icon_name(icon_name)
        .update(db)
        .await?;

    Ok(model.into())
}

pub async fn delete_location(db: &DatabaseConnection, location_id: Uuid) -> AppResult<()> {
    let result = db::location::Entity::delete_by_id(location_id)
        .exec(db)
        .await?;
    if result.rows_affected == 0 {
        return Err(AppError::DbRecordNotFound {
            record: "location".into(),
            source: None,
        });
    }
    Ok(())
}
