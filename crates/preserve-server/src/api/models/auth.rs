use serde::{Deserialize, Serialize};
use utoipa::IntoParams;

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct CreateLoginSession {
    pub csrf: String,
    pub nonce: String,
    pub pkce_verifier: String,
}

#[derive(Debug, Clone, Deserialize, Serialize, IntoParams)]
pub struct AuthCallbackParams {
    pub code: Option<String>,
    pub state: Option<String>,
    pub error: Option<String>,
    pub error_description: Option<String>,
}
