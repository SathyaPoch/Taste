# Taste

Taste is a crop marketplace prototype for buyers and farmers. Buyers can browse produce, save listings, send buy requests, chat with farmers, and review crops. Farmers can publish listings and manage requests. The Vue frontend uses the NestJS API for authentication and application data, backed by PostgreSQL through Prisma.

## Architecture

```text
Browser (Vue 3) -> Vite proxy -> NestJS API -> PostgreSQL (Docker, Prisma)
                                └-> Socket.IO for live chat
```

The API stores users, listings, buy requests, conversations, messages, reviews, and farmer verification data. Chat history and attachments persist in PostgreSQL. Pinia manages shared frontend state; browser localStorage is used for client preferences and session token storage.

## Requirements

- Node.js `^22.18.0` or `>=24.12.0` and npm
- Docker Desktop (for the local PostgreSQL database)

## Run locally

Start PostgreSQL from the repository root:

```sh
docker compose up -d postgres
```

Configure and start the API in a second terminal:

```sh
cd api
npm install
```

Create `api/.env` with these local development values:

```dotenv
DATABASE_URL="postgresql://taste:taste_dev_password@localhost:5432/taste?schema=public"
JWT_SECRET="replace-this-local-development-secret"
```

Then initialize the database and start the API:

```sh
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run start:dev
```

The API listens at <http://localhost:3000/api/v1>. The Vite dev server proxies `/api` and `/socket.io` to it.

Start the frontend in another terminal:

```sh
cd web/taste
npm install
npm run dev
```

Open <http://localhost:5173>.

## Development accounts

The API seed script creates development accounts with password `taste-demo-123`:

| Role | Phone | Name |
| --- | --- | --- |
| Farmer | `+85512345001` | Sample Farmer |
| Buyer | `+85512345002` | Sample Buyer |
| Admin | `+85512345003` | Sample Admin |
| Buyer | `+85512345004`–`+85512345008` | Sample chat and farmer applicant users |

These credentials and the local database password are for development only. Use a strong `JWT_SECRET` and change development credentials before deploying.

## Checks

Frontend checks from `web/taste`:

```sh
npm run test:unit -- --run
npm run build
npm run lint
```

API checks from `api`:

```sh
npm test -- --runInBand
npm run test:e2e
npm run lint
```

The E2E suite uses a mocked Prisma provider, so it does not require PostgreSQL. Swagger documentation is available at <http://localhost:3000/docs> while the API is running; the OpenAPI JSON is at <http://localhost:3000/docs-json>.

For API setup and endpoint details, see [api/README.md](api/README.md). The Vue template notes in [web/taste/README.md](web/taste/README.md) cover frontend tooling and scripts.
