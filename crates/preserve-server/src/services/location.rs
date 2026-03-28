use sea_orm::{
    ActiveModelTrait, ActiveValue::Set, DatabaseConnection, EntityTrait, IntoActiveModel,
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

pub async fn create_location(
    db: &DatabaseConnection,
    location: CreateLocation,
) -> AppResult<Location> {
    tracing::info!(create_location = ?location, "creating location");
    let model = db::location::ActiveModel {
        name: Set(location.name),
        ..Default::default()
    };
    let model = model.insert(db).await?;
    tracing::debug!(location = ?model, "location created");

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
    UpdateLocation { name }: UpdateLocation,
) -> AppResult<Location> {
    let mut model = db::location::Entity::find_by_id(location_id)
        .one(db)
        .await?
        .ok_or_else(|| AppError::DbRecordNotFound {
            record: "location".to_string(),
            source: None,
        })?
        .into_active_model();

    model.name = Set(name);

    let model = model.update(db).await?;

    Ok(model.into())
}

pub async fn list_locations(db: &DatabaseConnection) -> AppResult<Vec<Location>> {
    let locations = db::location::Entity::find().all(db).await?;

    Ok(locations.into_iter().map(Into::into).collect::<Vec<_>>())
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
