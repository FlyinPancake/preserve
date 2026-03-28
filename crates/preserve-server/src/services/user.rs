use sea_orm::{
    ActiveModelTrait, ActiveValue::Set, DatabaseConnection, EntityLoaderTrait, EntityTrait,
    IntoActiveModel,
};
use uuid::Uuid;

use crate::{
    api::models::{CreateUser, UpdateUser, User},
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

pub async fn create_user(db: &DatabaseConnection, user: CreateUser) -> AppResult<User> {
    tracing::info!(create_user = ?user, "creating user");
    let model = db::user::ActiveModel {
        username: Set(user.username),
        name: Set(user.name),
        ..Default::default()
    };
    let model = model.insert(db).await?;
    tracing::debug!(user = ?model, "user created");

    Ok(model.into())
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

pub async fn get_user_by_username(db: &DatabaseConnection, username: &str) -> AppResult<User> {
    db::user::Entity::find_by_username(username)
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

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn create_user_inserts_without_recursing_in_active_model_new() {
        let db = db::init("sqlite::memory:?cache=shared").await.unwrap();
        db.get_schema_registry("preserve_server::db::entities::*")
            .sync(&db)
            .await
            .unwrap();

        let user = create_user(
            &db,
            CreateUser {
                username: "alice".into(),
                name: Some("Alice".into()),
            },
        )
        .await
        .unwrap();

        assert_eq!(user.username, "alice");
        assert_eq!(user.name.as_deref(), Some("Alice"));
    }
}
