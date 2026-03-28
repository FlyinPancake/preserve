use sea_orm::{
    ActiveModelTrait, ActiveValue::Set, ColumnTrait, DatabaseConnection, EntityTrait,
    IntoActiveModel, QueryFilter,
};
use uuid::Uuid;

use crate::{
    api::models::{CreateItem, Item, UpdateItem},
    db,
    error::{AppError, AppResult},
};

impl From<db::item::Model> for Item {
    fn from(model: db::item::Model) -> Self {
        Self {
            id: model.id,
            location_id: model.location_id,
            custom_name: model.custom_name,
            quantity: model.quantity,
            quantity_unit: model.quantity_unit,
            notes: model.notes,
            added_by_user_id: model.added_by_user_id,
            created_at: model.created_at,
            updated_at: model.updated_at,
        }
    }
}

impl From<db::item::ModelEx> for Item {
    fn from(model: db::item::ModelEx) -> Self {
        db::item::Model::from(model).into()
    }
}

pub async fn create_item(db: &DatabaseConnection, item: CreateItem) -> AppResult<Item> {
    tracing::info!(create_item = ?item, "creating item");
    let model = db::item::ActiveModel {
        location_id: Set(item.location_id),
        custom_name: Set(item.custom_name),
        quantity: Set(item.quantity),
        quantity_unit: Set(item.quantity_unit),
        notes: Set(item.notes),
        added_by_user_id: Set(item.added_by_user_id),
        ..Default::default()
    };
    let model = model.insert(db).await?;
    tracing::debug!(item = ?model, "item created");

    Ok(model.into())
}

pub async fn get_item_by_id(db: &DatabaseConnection, item_id: Uuid) -> AppResult<Item> {
    db::item::Entity::find_by_id(item_id)
        .one(db)
        .await?
        .ok_or_else(|| AppError::DbRecordNotFound {
            record: "item".into(),
            source: None,
        })
        .map(Into::into)
}

pub async fn update_item(
    db: &DatabaseConnection,
    item_id: Uuid,
    UpdateItem {
        custom_name,
        quantity,
        quantity_unit,
        notes,
        added_by_user_id,
        location_id,
    }: UpdateItem,
) -> AppResult<Item> {
    let mut model = db::item::Entity::find_by_id(item_id)
        .one(db)
        .await?
        .ok_or_else(|| AppError::DbRecordNotFound {
            record: "item".to_string(),
            source: None,
        })?
        .into_active_model();

    model.custom_name = Set(custom_name);
    model.quantity = Set(quantity);
    model.quantity_unit = Set(quantity_unit);
    model.notes = Set(notes);
    model.added_by_user_id = Set(added_by_user_id);
    if let Some(location_id) = location_id {
        model.location_id = Set(location_id);
    }

    let model = model.update(db).await?;

    Ok(model.into())
}

pub async fn get_items_by_location_id(
    db: &DatabaseConnection,
    location_id: Uuid,
) -> AppResult<Vec<Item>> {
    let items = db::item::Entity::load()
        .filter(db::item::Column::LocationId.eq(location_id))
        .all(db)
        .await?;
    Ok(items.into_iter().map(Into::into).collect())
}

/// Delete an item by its ID
pub async fn delete_item(db: &DatabaseConnection, item_id: Uuid) -> AppResult<()> {
    let res = db::item::Entity::delete_by_id(item_id).exec(db).await?;
    if res.rows_affected == 0 {
        return Err(AppError::DbRecordNotFound {
            record: "item".to_string(),
            source: None,
        });
    }
    Ok(())
}
