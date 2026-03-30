use sea_orm::{
    ActiveValue::Set, DatabaseConnection, EntityLoaderTrait, EntityTrait, IntoActiveModel,
};
use uuid::Uuid;

use crate::{
    api::models::{UpdateUser, User},
    db,
    error::{AppError, AppResult},
};

impl From<db::user::Model> for User {
    fn from(model: db::user::Model) -> Self {
        Self {
            id: model.id,
            username: model.username,
            name: model.name,
            created_at: model.created_at,
            updated_at: model.updated_at,
        }
    }
}

impl From<db::user::ModelEx> for User {
    fn from(model: db::user::ModelEx) -> Self {
        db::user::Model::from(model).into()
    }
}

pub async fn get_user_by_id(db: &DatabaseConnection, user_id: Uuid) -> AppResult<User> {
    db::user::Entity::find_by_id(user_id)
        .one(db)
        .await?
        .ok_or_else(|| AppError::DbRecordNotFound {
            record: "user".into(),
            source: None,
        })
        .map(Into::into)
}

pub async fn update_user(
    db: &DatabaseConnection,
    user_id: Uuid,
    UpdateUser { name }: UpdateUser,
) -> AppResult<User> {
    let mut model = db::user::Entity::load()
        .filter_by_id(user_id)
        .one(db)
        .await?
        .ok_or_else(|| AppError::DbRecordNotFound {
            record: "user".to_string(),
            source: None,
        })?
        .into_active_model();

    model.name = Set(name);

    let model = model.update(db).await?;

    Ok(model.into())
}
