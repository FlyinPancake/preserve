use sea_orm::{
    ActiveModelTrait, ActiveValue::Set, DatabaseConnection, EntityTrait, IntoActiveModel,
};
use uuid::Uuid;

use crate::{
    api::models::{CreateProduct, Product, UpdateProduct},
    db,
    error::{AppError, AppResult},
};

impl From<db::product::Model> for Product {
    fn from(model: db::product::Model) -> Self {
        Self {
            id: model.id,
            name: model.name,
            created_at: model.created_at,
            updated_at: model.updated_at,
        }
    }
}

impl From<db::product::ModelEx> for Product {
    fn from(model: db::product::ModelEx) -> Self {
        db::product::Model::from(model).into()
    }
}

pub async fn create_product(db: &DatabaseConnection, product: CreateProduct) -> AppResult<Product> {
    tracing::info!(create_product = ?product, "creating product");
    let model = db::product::ActiveModel {
        name: Set(product.name),
        ..Default::default()
    };
    let model = model.insert(db).await?;
    tracing::debug!(product = ?model, "product created");

    Ok(model.into())
}

pub async fn get_product_by_id(db: &DatabaseConnection, product_id: Uuid) -> AppResult<Product> {
    db::product::Entity::find_by_id(product_id)
        .one(db)
        .await?
        .ok_or_else(|| AppError::DbRecordNotFound {
            record: "product".into(),
            source: None,
        })
        .map(Into::into)
}

pub async fn update_product(
    db: &DatabaseConnection,
    product_id: Uuid,
    UpdateProduct { name }: UpdateProduct,
) -> AppResult<Product> {
    let mut model = db::product::Entity::find_by_id(product_id)
        .one(db)
        .await?
        .ok_or_else(|| AppError::DbRecordNotFound {
            record: "product".to_string(),
            source: None,
        })?
        .into_active_model();

    model.name = Set(name);

    let model = model.update(db).await?;

    Ok(model.into())
}
