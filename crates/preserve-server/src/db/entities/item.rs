use sea_orm::{ActiveValue::Set, entity::prelude::*};

#[sea_orm::model]
#[derive(Debug, Clone, PartialEq, Eq, DeriveEntityModel)]
#[sea_orm(table_name = "item")]
pub struct Model {
    #[sea_orm(primary_key)]
    pub id: Uuid,
    pub custom_name: Option<String>,
    pub quantity: Option<Decimal>,
    pub quantity_unit: Option<String>,
    pub notes: Option<String>,
    pub added_by_user_id: Option<Uuid>,
    #[sea_orm(belongs_to, from = "added_by_user_id", to = "id")]
    pub added_by_user: Option<super::user::Entity>,
    #[sea_orm(index)]
    pub location_id: Uuid,
    #[sea_orm(belongs_to, from = "location_id", to = "id", on_delete = "Cascade")]
    pub location: HasOne<super::location::Entity>,
    pub created_at: DateTimeUtc,
    pub updated_at: DateTimeUtc,
}

#[async_trait::async_trait]
impl ActiveModelBehavior for ActiveModel {
    fn new() -> Self {
        Self {
            id: Set(Uuid::now_v7()),
            ..ActiveModelTrait::default()
        }
    }

    async fn before_save<C>(mut self, _db: &C, insert: bool) -> Result<Self, DbErr>
    where
        C: ConnectionTrait,
    {
        let now = chrono::Utc::now();
        if insert {
            self.created_at = Set(now);
        }
        self.updated_at = Set(now);
        Ok(self)
    }
}
