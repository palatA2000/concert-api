# Concert API

NestJS + Prisma backend for authentication, concert management, and seat reservations.

## Local Setup

### Prerequisites
- Node.js 20+
- pnpm 9+
- PostgreSQL running locally

### 1) Install dependencies
```bash
pnpm install
```

### 2) Configure environment variables
Create `.env` from `.env.example`:
```bash
cp .env.example .env
```

Required values:
- `DATABASE_URL` (PostgreSQL connection string)
- `JWT_SECRET` (token signing secret)
- `PORT` (default: `3000`)

Example from `.env.example`:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/concert?schema=public"
JWT_SECRET="change-this-secret"
PORT=3000
```

### 3) Generate Prisma client and run migrations
```bash
pnpm prisma:generate
pnpm prisma:migrate
```

### 4) (Optional) Seed admin account
```bash
pnpm prisma:seed
```

Default seeded admin credentials:
- email: `admin@mail.com`
- password: `123456`

### 5) Start the API
```bash
pnpm start:dev
```

API runs at `http://localhost:3000`.
CORS is enabled for `http://localhost:3000`.

## Application Architecture

The application follows a modular NestJS architecture with a controller-service-data access split.

### High-level structure
- `AppModule` wires feature modules: `AuthModule`, `ConcertModule`, `ReservationModule`, and `PrismaModule`.
- Each feature module groups:
  - `*.controller.ts`: HTTP routing + request validation boundary
  - `*.service.ts`: business logic
  - DTOs: typed request contracts with validation rules

### Core modules
- `PrismaModule` (global): provides `PrismaService` for DB access.
- `AuthModule`: register/login/me endpoints, JWT issuing, auth guards.
- `ConcertModule`: create/list/update/delete concerts, active concert listing for customers.
- `ReservationModule`: reserve/cancel seats and admin reservation analytics.

### Request and security flow
1. Request enters a controller.
2. Global `ValidationPipe` sanitizes and validates DTO input.
3. `JwtAuthGuard` verifies Bearer token and attaches JWT payload to request.
4. `AdminRoleGuard` enforces admin-only routes where required.
5. Service executes business logic and persists data through Prisma.

### Data model (Prisma)
- `User` (roles: `CUSTOMER`, `ADMIN`)
- `Concert` (seat inventory and soft-delete flag)
- `ConcertReserveTransaction` (reservation status: `RESERVE`, `CANCELLED`)

Notable constraints:
- One reservation record per `(concertId, userId)` (unique constraint)
- Indexed reservation lookups by concert/user and status

## Libraries and Their Roles

### Runtime dependencies
- `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`: NestJS framework runtime.
- `@nestjs/jwt`: JWT token signing and verification.
- `@prisma/client`: generated ORM client for database operations.
- `bcrypt`: password hashing and verification.
- `class-validator`, `class-transformer`: DTO validation and payload transformation.
- `reflect-metadata`, `rxjs`: required NestJS runtime support.

### Development and tooling
- `prisma`: schema/migration tooling and client generation.
- `typescript`, `ts-node`, `ts-jest`: TypeScript build + Jest transpilation.
- `jest`, `@nestjs/testing`: unit testing.
- `supertest`: HTTP-level API testing support.
- `eslint`, `prettier`, `typescript-eslint`: linting and formatting.

## Running Unit Tests

Run all unit tests:
```bash
pnpm test
```

Current test scope is `src/**/*.spec.ts`.

Latest local run result:
- 6 test suites passed
- 41 tests passed
