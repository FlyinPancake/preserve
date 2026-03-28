use sea_orm::entity::prelude::*;
use uuid::Uuid;

#[sea_orm::model]
#[derive(Debug, Clone, PartialEq, Eq, DeriveEntityModel)]
#[sea_orm(table_name = "household_locations")]
pub struct Model {
    #[sea_orm(primary_key)]
    pub household_id: Uuid,
    #[sea_orm(belongs_to, from = "household_id", to = "id", on_delete = "Cascade")]
    pub household: HasOne<super::household::Entity>,
    #[sea_orm(primary_key)]
    pub location_id: Uuid,
    #[sea_orm(belongs_to, from = "location_id", to = "id", on_delete = "Cascade")]
    pub location: HasOne<super::location::Entity>,
}

impl ActiveModelBehavior for ActiveModel {}
