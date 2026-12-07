# PageVault — Digital PDF Selling Platform

A production-oriented storefront for selling PDF guides with **manual UPI payments**, **admin verification**, and **private, account-tied PDF delivery**. No payment gateway, no OTPs, and no public PDF URLs.

- **Frontend:** React 19 + TypeScript + Vite 8 + Tailwind CSS v4
- **Backend:** ASP.NET Core Web API (.NET 10) + EF Core 10 + PostgreSQL
- **Auth:** JWT bearer tokens, BCrypt password hashing, Admin/Customer roles
- **Files:** local private filesystem (development), or a private Azure Blob container / Cloudflare R2 bucket (production)
- **Payments:** customer scans the store UPI QR, submits a transaction reference, admin approves or rejects manually

---

## What is included

**Storefront**
- Home page with featured guides, benefits, how-it-works, and FAQ
- Searchable product library and detailed product pages
- Buyer login, registration, and session persistence
- Checkout with server-computed order totals
- Secure payment page: authenticated UPI QR, UPI ID, amount, instructions, transaction reference submission
- Payment status page with live refresh while pending, approval/rejection states, and next actions

**Customer dashboard**
- Overview with owned guides, pending payments, orders, and spend
- My products library
- Order and payment history
- Secure PDF reader with download and open-in-new-tab options
- Profile and password management

**Admin studio**
- Dashboard with revenue, orders, customers, catalog stats, pending verifications, and recent orders
- Product CRUD, PDF upload, cover upload, publish/unpublish, archive
- Order search and status filtering
- Payment verification queue: approve or reject with remarks
- Customer list with lifetime approved spend
- UPI payment settings: UPI ID, instructions, and authenticated QR image upload

**Platform**
- JWT auth with role policies, account lockout checks, and rate limiting
- Private file storage abstraction (local, Azure Blob, or Cloudflare R2)
- Security headers, CORS allowlist, exception-to-JSON middleware
- EF Core migration + idempotent admin/payment-settings seeding
- 59 backend integration tests
- CI workflow for backend tests and frontend build

---

## Architecture

```
DigitalProductPlatform/
├─ backend/                       ASP.NET Core Web API
│  ├─ Controllers/                Customer + admin REST endpoints
│  ├─ Data/                       AppDbContext, seeder, design-time factory
│  ├─ DTOs/                       Request/response contracts and validation
│  ├─ Helpers/                    Settings, claims, password policy, exceptions
│  ├─ Middleware/                 Exception handling, security headers
│  ├─ Migrations/                 InitialCreate migration
│  ├─ Models/                     EF entities and enums
│  ├─ Services/                   Auth, JWT, products, orders, payments, storage, admin
│  ├─ Program.cs                  DI, middleware pipeline, JWT, CORS, rate limits
│  └─ appsettings*.json
├─ tests/DigitalProductPlatform.Tests/
│  ├─ ApiFactory.cs               WebApplicationFactory + InMemory DB + temp storage
│  ├─ ApiTestBase.cs              Auth/order/payment helpers
│  └─ *Tests.cs                   59 integration tests
├─ frontend/                      React SPA
│  ├─ src/components/             Shared UI, cards, covers, protected routes
│  ├─ src/components/ui/          Buttons, forms, dialogs, toasts, pagination
│  ├─ src/hooks/                  Auth, async data, asset blobs, debounce, titles
│  ├─ src/layouts/                Public, auth, customer dashboard, admin layouts
│  ├─ src/pages/                  Storefront, checkout, payment, dashboard, admin
│  ├─ src/services/               Axios API client and typed service modules
│  └─ wrangler.jsonc              Cloudflare Workers static assets & SPA routing
├─ Dockerfile                     Multi-stage .NET 10 image for Render
├─ .dockerignore                  Docker build context exclusions
├─ .github/workflows/ci.yml
├─ render.yaml                    Render Blueprint (API only)
└─ DigitalProductPlatform.sln
```

### Payment and access flow

1. Customer opens **Checkout**. The API creates (or safely reuses) a pending order using the product price stored server-side.
2. Customer pays the exact amount through UPI using the store QR/UPI ID.
3. Customer submits the UPI transaction reference. The payment becomes **Pending**.
4. Admin verifies the UTR and amount in the store's own UPI app:
   - **Approve** → payment `Paid`, order `Paid`, `ProductAccess` `Active`.
   - **Reject** → payment/order `Rejected`; any prior active access is revoked.
5. Only an active `ProductAccess` allows the private PDF endpoint to stream the file.

Submitting a transaction reference never grants access by itself. Duplicate UTRs are rejected with `409 Conflict`.

### PDF security model

- Uploaded PDFs are stored outside `wwwroot` through `IFileStorage` (`App_Data/private/...` locally, private Azure Blob or Cloudflare R2 in production).
- Product DTOs expose only `hasPdf`; storage keys and file URLs are never returned.
- `GET /api/products/{id}/pdf` requires a valid JWT and active access (admins bypass the access check). It streams the PDF inline with `Cache-Control: no-store`.
- Covers are public only for non-draft products. QR codes and payment settings require authentication.
- The frontend fetches the PDF as an authenticated blob and displays it in a session-only reader; public PDF links do not exist.

---

## Local development

### Prerequisites

- .NET SDK **10.0** (the project targets `net10.0`)
- Node.js **22+** and npm
- PostgreSQL **15+** (local install or Docker)
- `dotnet-ef` tool if you want to manage migrations manually:
  ```bash
  dotnet tool install --global dotnet-ef
  ```

### 1. Create the development database

With Docker:

```powershell
docker run --name pagevault-postgres -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=digitalproductplatform -p 5432:5432 -d postgres:17
```

Or with a local PostgreSQL install:

```powershell
psql -U postgres -c "CREATE DATABASE digitalproductplatform;"
```

The development connection string in `backend/appsettings.Development.json`:

```
Host=localhost;Port=5432;Database=digitalproductplatform;Username=postgres;Password=postgres
```

`appsettings.json` contains local development defaults; `appsettings.Development.json` overrides them locally. Do not put Neon or production credentials in either file—use environment variables, the gitignored `appsettings.Local.json`, or `backend/.env.local`.

The API applies migrations automatically on first run when `Database:MigrateOnStartup=true`. If the database does not exist yet, the PostgreSQL role needs `CREATEDB` permission, or create it first with the command above.

### 2. Run the API

```bash
dotnet restore
dotnet run --project backend
```

- API: `http://localhost:5080`
- Health check: `http://localhost:5080/api/health`
- Swagger UI (Development only): `http://localhost:5080/swagger`
- Development starts with `Database:MigrateOnStartup=true`, so migrations are applied and the admin/settings seed runs automatically.
- Manual migration alternative:
  ```bash
  dotnet ef database update --project backend --startup-project backend
  ```
  The design-time factory reads `ConnectionStrings__DefaultConnection`, then `DATABASE_URL_UNPOOLED`/`DATABASE_URL` from environment variables or `backend/.env.local`. Set `ConnectionStrings__DefaultConnection` to target a different database (for example, local PostgreSQL).

Development admin credentials (from `appsettings.Development.json`):

```
Email:    admin@digitalstore.local
Password: Admin@12345
```

> These credentials and the development JWT key are for local use only. Replace all secrets before deploying.

### 3. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

- App: `http://localhost:5173`
- API base URL is configured by `frontend/.env.example`:
  ```
  VITE_API_BASE_URL=http://localhost:5080
  ```
  Copy it to `.env.local` if you need a different API URL.
- CORS for `localhost:5173` is already allowed in `appsettings.Development.json`.

### First-use checklist

1. Sign in as the seeded admin.
2. Open **Admin → Payment settings**, set the store UPI ID, instructions, and upload the UPI QR image.
3. Open **Admin → Products → Add product**, save the details, upload a PDF (required before publishing), optionally upload a cover, then publish.
4. Register a customer account in a separate browser/session.
5. Buy the guide: complete checkout, pay the UPI amount, submit the UTR.
6. Approve the payment in **Admin → Payments**. Confirm the guide appears in the customer's **My products** and opens in the secure reader.

---

## Configuration

Production values should come from environment variables (double underscores for nested keys). See `backend/.env.example` for a reference.

| Variable | Purpose |
| --- | --- |
| `ConnectionStrings__DefaultConnection` | PostgreSQL connection string (key-value, or a `postgres://` URL) |
| `DATABASE_URL` | Optional Neon pooled URL fallback when `ConnectionStrings__DefaultConnection` is not set |
| `DATABASE_URL_UNPOOLED` | Optional direct Neon URL used for migrations |
| `Jwt__Key` | JWT signing key; use a long random secret |
| `Jwt__Issuer`, `Jwt__Audience`, `Jwt__ExpiryMinutes` | Token settings (defaults are fine) |
| `AdminUser__Email`, `AdminUser__Password`, `AdminUser__Name` | Admin account upserted on boot: created if missing, promoted to the Admin role, and synced to the configured password |
| `Cors__AllowedOrigins__0`, `...__1` | Frontend origins allowed by CORS |
| `Storage__Provider` | `Local`, `AzureBlob`, or `R2` |
| `Storage__LocalRoot` | Private local storage root (local provider) |
| `Storage__ConnectionString`, `Storage__Container` | Private Azure Blob container (Azure provider) |
| `Storage__AccessKey`, `Storage__SecretKey` | R2 API token credentials (R2 provider) |
| `Storage__Endpoint`, `Storage__Bucket` | R2 S3 endpoint (`https://<account-id>.r2.cloudflarestorage.com`) and private bucket (R2 provider) |
| `Storage__Region` | R2 signing region; keep `auto` |
| `Storage__MaxPdfSizeMb`, `Storage__MaxImageSizeMb` | Upload limits |
| `Database__MigrateOnStartup` | Apply migrations on boot |
| `RateLimiting__Enabled`, `RateLimiting__PermitLimit`, `RateLimiting__WindowSeconds` | Global per-IP limits |
| `PaymentSettings__UPIId` | Optional initial UPI ID for the first-run settings seed |

Notes:
- Set `Database__MigrateOnStartup=true` for the first production deployment (or run migrations separately) and consider turning it off for regular boots.
- The configured admin credentials are authoritative: on each boot the account is promoted to Admin and reset to `AdminUser__Password` if it no longer matches.
- The admin settings page is the source of truth for UPI ID, instructions, and QR image.
- Uploaded files are never served from a public folder.

---

## API summary

All routes are under `/api`. `Auth` means a valid JWT is required; `Admin` means the Admin role is required.

### Authentication

| Method | Route | Access |
| --- | --- | --- |
| POST | `/auth/register` | Public |
| POST | `/auth/login` | Public (rate limited) |
| GET | `/auth/me` | Auth |
| PUT | `/auth/profile` | Auth |
| POST | `/auth/change-password` | Auth |

### Storefront

| Method | Route | Access |
| --- | --- | --- |
| GET | `/products?search=` | Public (published only) |
| GET | `/products/{id}` | Public (published only) |
| GET | `/products/{id}/cover` | Public for non-draft products |
| GET | `/products/{id}/access` | Auth |
| GET | `/products/{id}/pdf` | Auth + active access |

### Orders and payments

| Method | Route | Access |
| --- | --- | --- |
| POST | `/orders` | Auth |
| GET | `/orders/my-orders` | Auth |
| GET | `/orders/{id}` | Auth (owner or admin) |
| POST | `/payments/submit` | Auth (rate limited) |
| GET | `/payments/my` | Auth |
| GET | `/payments/{id}` | Auth (owner or admin) |
| GET | `/payment-settings` | Auth |
| GET | `/payment-settings/qr` | Auth |

### Admin

| Method | Route | Access |
| --- | --- | --- |
| GET | `/admin/dashboard/stats` | Admin |
| GET | `/admin/customers?search=` | Admin |
| GET/POST | `/admin/products` | Admin |
| GET/PUT/DELETE | `/admin/products/{id}` | Admin (DELETE archives) |
| POST | `/admin/products/{id}/publish`, `/unpublish` | Admin |
| POST | `/admin/products/{id}/upload-pdf`, `/upload-cover` | Admin |
| GET | `/admin/orders` | Admin (paged, filterable) |
| GET | `/admin/payments`, `/admin/payments/pending` | Admin |
| POST | `/admin/payments/{id}/approve`, `/reject` | Admin |
| PUT | `/admin/payment-settings` | Admin |
| POST | `/admin/payment-settings/qr` | Admin |

Successful invoice-style totals are computed server-side. Key errors: `401` unauthenticated, `403` PDF access denied, `409` duplicate email/UTR/ownership conflicts, `422` publish without a PDF, `429` rate limit.

---

## Frontend routes

| Route | Purpose |
| --- | --- |
| `/` | Landing page |
| `/products`, `/products/:id` | Library and product details |
| `/login`, `/register` | Authentication |
| `/checkout/:productId` | Protected checkout |
| `/payment/:orderId` | Protected UPI payment page |
| `/payment-status/:orderId` | Protected verification status |
| `/dashboard` | Customer overview |
| `/dashboard/products` | Owned guides |
| `/dashboard/orders`, `/dashboard/payments` | Purchase history |
| `/dashboard/read/:productId` | Secure PDF reader |
| `/dashboard/profile` | Profile and password |
| `/admin` | Admin overview |
| `/admin/products`, `/admin/products/create`, `/admin/products/:id/edit` | Catalog management |
| `/admin/orders`, `/admin/payments`, `/admin/customers` | Sales operations |
| `/admin/payment-settings`, `/admin/profile` | Store settings and admin account |

The frontend uses route-level lazy loading, accessible focus states, responsive tables/cards, toast notifications, and modal confirmations for destructive actions.

---

## Tests and verification

```bash
# Backend integration tests (59 tests, WebApplicationFactory + EF InMemory)
dotnet test DigitalProductPlatform.sln

# Frontend typecheck + production build
cd frontend
npm run typecheck
npm run build
```

The integration suite covers registration/login, role enforcement, product publishing and validation, order creation, duplicate UTR handling, manual approval/rejection, PDF access control, payment settings, admin stats, and customer listing. File storage in tests uses a temporary local root; the database is EF InMemory. Run the API against the target PostgreSQL database in staging before a production release.

CI (`.github/workflows/ci.yml`) builds and tests the backend and typechecks/bundles the frontend on every push and pull request.

---

## Deployment

### Backend (Render Docker Web Service + Neon PostgreSQL)

The repo includes a root `Dockerfile`, `.dockerignore`, and `render.yaml` (Blueprint). Render builds the .NET 10 image, so no .NET SDK needs to be installed on Render.

1. Create a Neon PostgreSQL project (Singapore is a good match for the Render Singapore region). Copy both the pooled and direct connection strings. Use the pooled URL for application traffic and the direct URL for migrations.
2. In Render, create a **Web Service** from this GitHub repo with:
   - Language: **Docker**
   - Branch: `main`
   - Root Directory: blank
   - Dockerfile Path: `./Dockerfile`
   - Region: Singapore (if available)
   - Instance Type: Free for testing
3. Set these environment variables:
   - `ASPNETCORE_ENVIRONMENT=Production`
   - `ASPNETCORE_URLS=http://0.0.0.0:10000`
   - `ASPNETCORE_FORWARDEDHEADERS_ENABLED=true`
   - `ConnectionStrings__DefaultConnection=<pooled Neon connection string>`
   - `DATABASE_URL_UNPOOLED=<direct Neon connection string>` (used by `Database__MigrateOnStartup`)
   - `Jwt__Key`, `AdminUser__*`, and `Cors__AllowedOrigins__0`
   - The `Storage__*` variables for R2 or Azure Blob (see `backend/.env.example`)
4. Use `Storage__Provider=R2` with a **private** bucket. Set `Storage__AccessKey`, `Storage__SecretKey`, `Storage__Endpoint`, `Storage__Bucket`, and keep `Storage__Region=auto`. Create the R2 API token with **Object Read & Write** scoped to that bucket; public access and custom domains are not needed because files are streamed by the API. Azure Blob remains supported via `Storage__Provider=AzureBlob`.
5. Set `Cors__AllowedOrigins__0` to the deployed Cloudflare Pages origin.
6. Deploy. First boot uses `Database__MigrateOnStartup=true`; set it to `false` after the schema is created.
7. Verify `https://<your-service>.onrender.com/api/health`, sign in as admin, and configure payment settings/QR.

Both key-value strings and `postgres://` URLs are accepted for `ConnectionStrings__DefaultConnection` and `DATABASE_URL_UNPOOLED`. The API prefers `ConnectionStrings__DefaultConnection`, falls back to `DATABASE_URL`, and uses `DATABASE_URL_UNPOOLED` for migrations when present.

> Render free web services spin down after inactivity, and Neon free databases scale to zero when idle. Expect a cold-start delay on the first request.

### Frontend (Cloudflare Pages)

1. In the Cloudflare dashboard, open **Workers & Pages → Create application → Pages → Connect to Git**, and select this repository.
2. Set:
   - Project name: `pagevault-web`
   - Production branch: `main`
   - Framework preset: **Vite**
   - Root directory: `frontend`
   - Build command: `npm run build`
   - Build output directory: `dist`
3. Add the build-time environment variables:
   ```
   VITE_API_BASE_URL=https://<your-render-service>.onrender.com
   NODE_VERSION=22
   ```
   Use the public API origin with no trailing slash. `NODE_VERSION=22` keeps the build on Node 22.12+ (required by Vite 8); `frontend/.nvmrc` also pins Node 22.
4. Save and deploy. Cloudflare Pages serves `/index.html` automatically for SPA routes when no `404.html` is present (and [frontend/wrangler.jsonc](frontend/wrangler.jsonc) handles SPA routing if deploying as a Cloudflare Worker).
5. Add the Cloudflare Pages URL to `Cors__AllowedOrigins__0` and redeploy/restart the API.

### Database migration (Neon direct connection)

The API can apply migrations automatically on boot. To apply them manually, run:

```powershell
dotnet ef database update --project backend/DigitalProductPlatform.Api.csproj --startup-project backend/DigitalProductPlatform.Api.csproj
```

The design-time factory reads `ConnectionStrings__DefaultConnection`, then `DATABASE_URL_UNPOOLED`, then `DATABASE_URL` from environment variables or `backend/.env.local`. When `DATABASE_URL_UNPOOLED` is present, the **direct (non-pooled)** Neon URL is used automatically. Set `ConnectionStrings__DefaultConnection` to override it.

Verify the tables in the Neon SQL Editor before testing CRUD operations.

### Operational notes

- Manual UPI verification is intentional. There is no automatic payment confirmation, refund automation, or email notification.
- Keep the private PDF container private. Never add public CDN routes to uploaded guides.
- Back up the PostgreSQL database and the PDF storage independently; database backups do not include uploaded files.
- Rotate the JWT key to invalidate all sessions. The configured admin account is re-synced to `AdminUser__Password` on boot.
