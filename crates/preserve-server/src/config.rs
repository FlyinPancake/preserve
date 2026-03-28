use serde::Deserialize;

static ENV_PREFIX: &str = "PRESERVE_";

#[derive(Debug, Clone, Deserialize)]
pub struct Config {
    pub database_url: String,
}

impl Config {
    pub fn load() -> Result<Self, envy::Error> {
        envy::prefixed(ENV_PREFIX).from_env()
    }
}
