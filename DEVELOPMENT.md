# Development

## Authelia

Local development can run a bundled Authelia identity provider from
`compose.dev.yaml`.

Start it with:

```bash
docker compose -f compose.dev.yaml up -d authelia
```

The dev instance listens on `https://auth.localtest.me:8443` and loads its settings
from [authelia/configuration.yml](/var/home/flyinpancake/projects/personal/preserve/authelia/configuration.yml).
It uses a self-signed certificate, so the browser will warn about the TLS
certificate the first time you open it.

This setup is only for local development. It uses:

- a file-backed user database
- local SQLite storage
- a preconfigured OIDC client for Preserve

### Dev user

Authelia ships with one local user for development:

- Username: `preserve`
- Password: `preserve-dev-admin`

### Preserve OIDC values

Preserve should be configured against the local Authelia instance with:

- Auth UI URL: `https://auth.localtest.me:8443`
- Issuer URL: `https://auth.localtest.me:8443`
- Client ID: `preserve-dev`
- Client Secret: `preserve-dev-client-secret`
- Redirect URI: `http://localhost:3000/auth/callback`
- Frontend URL: `http://localhost:4000/`
- Allow insecure OIDC TLS: `true`

The matching Preserve environment variables are:

```bash
PRESERVE_OIDC_ISSUER_URL=https://auth.localtest.me:8443
PRESERVE_OIDC_CLIENT_ID=preserve-dev
PRESERVE_OIDC_CLIENT_SECRET=preserve-dev-client-secret
PRESERVE_OIDC_REDIRECT_URL=http://localhost:3000/auth/callback
PRESERVE_FRONTEND_URL=http://localhost:4000/
PRESERVE_OIDC_ALLOW_INSECURE=true
```

### Notes

- The Authelia config is predeclaring the Preserve client, so there is no
  separate admin UI bootstrap step just to get a local login working.
- The OIDC client uses the authorization code flow with `S256` PKCE enabled.
- `localtest.me` resolves to `127.0.0.1`, which satisfies Authelia's cookie
  domain validation better than bare `localhost`.
- If you change the local callback URL, update both Preserve and
  `authelia/configuration.yml`.
