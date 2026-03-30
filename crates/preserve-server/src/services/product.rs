use crate::{api::models::Product, db};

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
