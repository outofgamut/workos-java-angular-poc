# WorkOS AuthKit POC — Java + Angular

Minimal monorepo demonstrating WorkOS AuthKit integration with an Angular 17 frontend and a Spring Boot 3.2 API, running entirely via Docker Compose (no local JDK required).

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- A [WorkOS](https://workos.com/) account with AuthKit configured

## Setup

1. Copy the environment file and fill in your WorkOS credentials:

   ```bash
   cp .env.example .env
   ```

   Edit `.env` with your values:

   ```
   WORKOS_API_KEY=sk_...
   WORKOS_CLIENT_ID=client_...
   WORKOS_REDIRECT_URI=http://localhost:4200/callback
   APP_FRONTEND_URL=http://localhost:4200
   ```

2. Update the Angular environment with your client ID:

   Edit `web/src/app/environments/environment.ts` and replace `client_REPLACE_ME` with your `WORKOS_CLIENT_ID`.

3. **Configure WorkOS Dashboard redirects:**

   In the [WorkOS Dashboard](https://dashboard.workos.com) → **Redirects** section:

   - **Redirect URIs:** Add `http://localhost:4200/callback`
   - **Logout URIs:** Add `http://localhost:4200/login`
   - **App homepage URL:** Set to `http://localhost:4200`

   Under **Authentication**, ensure **Email + Password** (or your desired method) is enabled.

4. Start the services:

   ```bash
   docker compose up
   ```

   - API (Spring Boot): http://localhost:8080
   - Web (Angular): http://localhost:4200

   First run will take a few minutes to download Maven/npm dependencies.

## Architecture

```
workos-java-angular-poc/
├── docker-compose.yml           # Orchestrates both services
├── .env.example                 # Environment variable template
├── api/                         # Spring Boot (Maven, Java 21)
│   ├── pom.xml
│   └── src/main/java/com/example/poc/
│       ├── PocApplication.java
│       ├── config/SecurityConfig.java
│       └── controller/
│           ├── AuthController.java   # Server-side token exchange
│           └── MeController.java     # JWT-protected user info
└── web/                         # Angular 17 (standalone components)
    ├── package.json
    └── src/app/
        ├── app.component.ts     # Callback handler
        ├── auth/
        │   ├── auth.service.ts  # Login, callback, logout
        │   └── auth.guard.ts    # Route protection
        └── pages/
            ├── login/           # Sign-in card
            └── home/            # User profile + JWT verification
```

## Auth Flow

### Sign In
1. User navigates to `http://localhost:4200` → redirected to `/login`
2. Clicking **Sign In** redirects to the WorkOS-hosted AuthKit page
3. After authenticating, WorkOS redirects to `/callback?code=xxx`
4. Angular POSTs the code to Spring Boot (`POST /api/auth/callback`)
5. Spring Boot exchanges the code with WorkOS server-to-server and returns the access token + user profile
6. Token stored in `localStorage` as `workos_access_token`, user profile as `workos_user`
7. `/home` loads, displays user info, and verifies JWT against `GET /api/me`

### Sign Out
1. User clicks **Sign Out**
2. `localStorage` is cleared (token + user data)
3. The `sid` (session ID) claim is extracted from the JWT
4. Browser redirects to `https://api.workos.com/user_management/sessions/logout?session_id={sid}&return_to=http://localhost:4200/login`
5. WorkOS revokes the server-side session and redirects back to `/login`

> **Important:** The logout redirect (`http://localhost:4200/login`) must be registered as a Logout URI in the WorkOS Dashboard for server-side session revocation to work. Without it, the WorkOS session remains active even after local tokens are cleared.

## Manual Verification Checklist

- [ ] `docker compose up` starts both services without errors
- [ ] Navigating to http://localhost:4200 redirects to `/login`
- [ ] Clicking **Sign In** redirects to the WorkOS-hosted login page
- [ ] After login, `/home` loads and displays user name, email, and verification badges
- [ ] The JWT is visible in `localStorage` under `workos_access_token`
- [ ] User profile is visible in `localStorage` under `workos_user`
- [ ] Clicking **Sign Out** redirects through WorkOS logout and back to `/login`
- [ ] After logout, both `workos_access_token` and `workos_user` are gone from `localStorage`
- [ ] After logout, the session shows as ended in the WorkOS Dashboard
- [ ] After logout, re-attempting `GET /api/me` with the old token returns 401
