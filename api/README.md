# Taste API

NestJS REST and Socket.IO API with Prisma and PostgreSQL. The API contract and ERD are documented in [`../docs/api.md`](../docs/api.md) and [`../docs/erd.md`](../docs/erd.md).

## Local setup

1. From the repository root, start PostgreSQL: `docker compose up -d postgres`.
2. In `api/`, install dependencies: `npm install`.
3. Create `api/.env` with local values:

   ```dotenv
   DATABASE_URL="postgresql://taste:taste_dev_password@localhost:5432/taste?schema=public"
    FRONTEND_ORIGIN="http://localhost:5173"
   JWT_SECRET="replace-this-local-development-secret"
   ```

4. Generate Prisma Client and apply migrations: `npm run prisma:generate` then `npm run prisma:migrate`.
5. Seed development records: `npm run prisma:seed`.
6. Start the API: `npm run start:dev`.

The API listens on port 3000 with the `/api/v1` prefix. Signup and login are `POST /api/v1/auth/signup` and `POST /api/v1/auth/login`; login returns a bearer token. Send it as `Authorization: Bearer <accessToken>` to protected endpoints. Public signup supports buyers and farmers; it cannot create admins.

## API documentation

With the API running, open [Swagger UI](http://localhost:3000/docs) or download the OpenAPI document from [the JSON endpoint](http://localhost:3000/docs-json). Use the **Authorize** button in Swagger UI to enter a JWT bearer token.

## Testing and linting

Run these commands from `api/`:

```sh
npm test -- --runInBand       # unit tests
npm run test:e2e              # HTTP E2E tests
npm run lint                  # ESLint
```

The E2E tests create a Nest application and override Prisma with an isolated mock, so PostgreSQL is not required for the test suite.

Helmet security headers are enabled. Login is limited to 10 requests per IP per 15 minutes. REST and Socket.IO CORS allow only `FRONTEND_ORIGIN` (defaults to `http://localhost:5173`); set it to the deployed frontend origin in production.

Listings are available at `GET /api/v1/listings`; creating, updating, or deleting listings requires authentication. Buy request endpoints are under `/api/v1/buy-requests` and require authentication. See the API contract for the full endpoint list.

Authenticated chat endpoints include `GET/POST /api/v1/chat/conversations` and `GET /api/v1/chat/conversations/:id/messages`. The Socket.IO namespace is `/chat`; pass the JWT in `auth.token`, join with `conversation:join`, and send `{ conversationId, message: { text?, imageData? } }` via `message:send`. Participants receive persisted messages via `message:new`. The frontend reloads history on reconnect. Image attachments use base64 data URLs; the socket payload limit is 8 MB.

## Seed accounts

The seed script creates a sample farmer (`+85512345001`), buyer (`+85512345002`), admin (`+85512345003`), chat users (`+85512345004`–`+85512345006`), and farmer applicants (`+85512345007`–`+85512345008`). All use the development password `taste-demo-123`. Seeding also creates sample listings and a buy request. Change these credentials and use a strong JWT secret before deploying beyond local development.
