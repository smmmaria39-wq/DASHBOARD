# TRADING-BRAIN Dashboard

Standalone static frontend for the Railway-hosted TRADING-BRAIN backend.

## Configure
Edit `assets/js/config.js` and replace `https://YOUR-RAILWAY-SERVICE.up.railway.app` with the public Railway service origin. This is a public URL only. Never place Firebase credentials, the connector API secret, dashboard passwords or private keys in this project.

## Run
Serve this folder over HTTP(S); do not open pages using `file://`. For local testing, use a static server such as `npx serve .`. Deploy to any HTTPS static host.

## Expected API
The frontend expects `/api/v1` endpoints:
- `POST /auth/login` with `{username,password}`; backend sets Secure, HttpOnly, SameSite session cookie.
- `POST /auth/logout`; `GET /auth/me`.
- `GET /dashboard/overview`, `/decisions`, `/trades`, `/analytics`, `/notifications`, `/settings`.
- `POST /controls/pause` with `{reason}`, `/controls/resume`, `/controls/stop` with `{reason}`.

Use a consistent response envelope such as `{success:true,data:{...}}`; direct response objects are also accepted. Match backend field names to the page modules or update the relevant API/page module.

## Security
Enable HTTPS, strict exact-origin CORS with credentials, server-side session authorization, CSRF protection for state-changing requests, rate limits and audit logging. Hash passwords on the backend. Do not expose Firebase Admin credentials or connector secrets. The dashboard controls only analysis/simulation state. This frontend is for PAPER mode and virtual positions only; it does not place, modify or close live MT5 orders.
