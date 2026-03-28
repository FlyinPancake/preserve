use chrono::{DateTime, Utc};
use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};
use utoipa::ToSchema;
use uuid::Uuid;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, ToSchema)]
pub struct CreateItem {
    pub location_id: Uuid,
    pub custom_name: Option<String>,
    #[schema(value_type = String)]
    pub quantity: Option<Decimal>,
    pub quantity_unit: Option<String>,
    pub notes: Option<String>,
    pub added_by_user_id: Option<Uuid>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, ToSchema)]
pub struct UpdateItem {
    pub location_id: Option<Uuid>,
    pub custom_name: Option<String>,
    #[schema(value_type = String)]
    pub quantity: Option<Decimal>,
    pub quantity_unit: Option<String>,
    pub notes: Option<String>,
    pub added_by_user_id: Option<Uuid>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, ToSchema)]
pub struct Item {
    pub id: Uuid,
    pub location_id: Uuid,
    pub custom_name: Option<String>,
    #[schema(value_type = String)]
    pub quantity: Option<Decimal>,
    pub quantity_unit: Option<String>,
    pub notes: Option<String>,
    pub added_by_user_id: Option<Uuid>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}
