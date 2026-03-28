use sea_orm::entity::prelude::*;
use uuid::Uuid;

#[sea_orm::model]
#[derive(Debug, Clone, PartialEq, Eq, DeriveEntityModel)]
#[sea_orm(table_name = "item_locations")]
pub struct Model {
    #[sea_orm(primary_key)]
    pub item_id: Uuid,
    #[sea_orm(belongs_to, from = "item_id", to = "id", on_delete = "Cascade")]
    pub item: HasOne<super::item::Entity>,
    #[sea_orm(primary_key)]
    pub location_id: Uuid,
    #[sea_orm(belongs_to, from = "location_id", to = "id", on_delete = "Cascade")]
    pub location: HasOne<super::location::Entity>,
}

impl ActiveModelBehavior for ActiveModel {}
