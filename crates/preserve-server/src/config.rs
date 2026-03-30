use reqwest::Url;
use serde::Deserialize;

static ENV_PREFIX: &str = "PRESERVE_";

#[derive(Debug, Clone, Deserialize)]
pub struct Config {
    pub database_url: String,
    #[serde(flatten)]
    pub auth: AuthConfig,
}

#[derive(Debug, Clone, Deserialize)]
pub struct AuthConfig {
    pub oidc_issuer_url: String,
    pub oidc_client_id: String,
    pub oidc_client_secret: String,
    pub oidc_redirect_url: Url,
    pub session_cookie_secret: String,
    pub frontend_url: String,
    #[serde(default, deserialize_with = "serialize::deserialize_stringified_any")]
    pub oidc_allow_insecure: bool,
}

impl Config {
    pub fn load() -> Result<Self, envy::Error> {
        envy::prefixed(ENV_PREFIX).from_env()
    }
}

mod serialize {
    use serde::de;
    use std::{fmt, fmt::Display, marker::PhantomData, str::FromStr};

    pub fn deserialize_stringified_any<'de, D, T>(deserializer: D) -> Result<T, D::Error>
    where
        D: de::Deserializer<'de>,
        T: FromStr,
        T::Err: Display,
    {
        deserializer.deserialize_any(StringifiedAnyVisitor(PhantomData))
    }

    pub struct StringifiedAnyVisitor<T>(PhantomData<T>);

    impl<'de, T> de::Visitor<'de> for StringifiedAnyVisitor<T>
    where
        T: FromStr,
        T::Err: Display,
    {
        type Value = T;

        fn expecting(&self, formatter: &mut fmt::Formatter) -> fmt::Result {
            formatter.write_str("a string containing json data")
        }

        fn visit_str<E>(self, v: &str) -> Result<Self::Value, E>
        where
            E: de::Error,
        {
            Self::Value::from_str(v).map_err(E::custom)
        }
    }
}
