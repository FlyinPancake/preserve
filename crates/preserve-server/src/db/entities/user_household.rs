use sea_orm::entity::prelude::*;
use uuid::Uuid;

#[sea_orm::model]
#[derive(Debug, Clone, PartialEq, Eq, DeriveEntityModel)]
#[sea_orm(table_name = "user_households")]
pub struct Model {
    #[sea_orm(primary_key)]
    pub user_id: Uuid,
    #[sea_orm(belongs_to, from = "user_id", to = "id", on_delete = "Cascade")]
    pub user: HasOne<super::user::Entity>,
    #[sea_orm(primary_key)]
    pub household_id: Uuid,
    #[sea_orm(belongs_to, from = "household_id", to = "id", on_delete = "Cascade")]
    pub household: HasOne<super::household::Entity>,
}

impl ActiveModelBehavior for ActiveModel {}
