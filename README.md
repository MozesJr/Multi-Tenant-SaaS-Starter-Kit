# Multi-Tenant SaaS Starter Kit

A production-ready boilerplate for building multi-tenant SaaS applications, featuring a complete authentication system, row-based multi-tenancy, role-based access control (RBAC), and a modern dashboard shell — ready to be extended for your next product.

![Status](https://img.shields.io/badge/status-active-success)
![License](https://img.shields.io/badge/license-MIT-blue)

---

## ✨ Features

- 🔐 **Authentication** — Register, login, logout, JWT access + refresh token rotation, forgot/reset password
- 🏢 **Multi-Tenancy** — Row-based tenant isolation, users can belong to multiple tenants
- 🛡️ **RBAC** — Base roles (`ADMIN`/`MEMBER`) + configurable custom roles with granular permissions per tenant
- 👥 **Tenant Management** — CRUD tenants, invite members via email link, manage member roles
- 📊 **Dashboard Shell** — Sidebar, topbar, breadcrumbs, dark mode, tenant switcher — ready to extend
- 🔌 **RESTful API** — Versioned (`/api/v1`), standardized response format, Swagger docs
- 🐳 **Dockerized** — Full dev environment with `docker-compose up`
- ⚡ **Realtime-ready** — Socket.io structure pre-configured (optional)

---

## 🛠️ Tech Stack

| Layer               | Technology                                                            |
| ------------------- | --------------------------------------------------------------------- |
| **Backend**         | [NestJS](https://nestjs.com/) + TypeScript (strict mode)              |
| **Frontend**        | [Vue 3](https://vuejs.org/) + [Quasar Framework](https://quasar.dev/) |
| **Database**        | PostgreSQL + [Prisma ORM](https://www.prisma.io/)                     |
| **Cache / Session** | Redis                                                                 |
| **Auth**            | JWT (Access + Refresh Token), RBAC                                    |
| **Realtime**        | Socket.io (structure prepared)                                        |
| **Infra**           | Docker + Docker Compose                                               |

---

## 📂 Project Structure

saas-starter/
├── docker-compose.yml
├── .gitignore
├── README.md
│
├── backend/ # NestJS API
│ ├── Dockerfile
│ ├── package.json
│ ├── tsconfig.json
│ ├── nest-cli.json
│ ├── .env.example
│ ├── prisma/
│ │ ├── schema.prisma # User, Tenant, Role, Permission, etc.
│ │ └── seed.ts # Superadmin + demo tenant seeder
│ └── src/
│ ├── main.ts # Bootstrap, global guards/filters
│ ├── app.module.ts
│ ├── prisma/ # PrismaService (global module)
│ ├── auth/ # Register, login, JWT, refresh token
│ │ ├── dto/
│ │ ├── guards/
│ │ └── strategies/
│ ├── tenants/ # Tenant CRUD, member management, RBAC
│ │ ├── dto/
│ │ └── guards/ # RolesGuard
│ └── common/
│ ├── decorators/ # @Public(), @Roles(), @CurrentUser()
│ ├── filters/ # Standard error response
│ └── interceptors/ # Standard success response
│
└── frontend/ # Vue 3 + Quasar SPA
├── Dockerfile
├── nginx.conf
├── package.json
├── quasar.config.js
├── .env.example
└── src/
├── App.vue
├── boot/
│ ├── axios.ts # Axios instance + auto token refresh
│ └── pinia.ts
├── stores/
│ └── auth.ts # Pinia: user, tokens, active tenant
├── router/
│ ├── index.ts # JWT-based navigation guard
│ └── routes.ts
├── layouts/
│ ├── AuthLayout.vue
│ └── MainLayout.vue # Sidebar + topbar + breadcrumb + dark mode
└── pages/
├── auth/ # Login, Register, Forgot/Reset Password
├── dashboard/ # Dashboard skeleton
└── tenants/ # Tenant list + member management

---

## 🚀 Getting Started

### Prerequisites

- Docker & Docker Compose
- Node.js 20+ (only if running outside Docker)

### 1. Clone & Configure Environment

```bash
git clone https://github.com/MozesJr/saas-starter.git
cd saas-starter

# Backend env
cp backend/.env.example backend/.env

# Frontend env
cp frontend/.env.example frontend/.env
```

> Edit `backend/.env` and update `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` with strong random strings (min 32 chars).

### 2. Run with Docker Compose

```bash
docker compose up --build
```

This will spin up:

| Service               | URL                            |
| --------------------- | ------------------------------ |
| Frontend (Quasar dev) | http://localhost:9000          |
| Backend API           | http://localhost:3000/api/v1   |
| Swagger Docs          | http://localhost:3000/api/docs |
| PostgreSQL            | localhost:5432                 |
| Redis                 | localhost:6379                 |

### 3. Run Database Migration & Seed

```bash
docker compose exec backend npx prisma migrate dev --name init
docker compose exec backend npm run db:seed
```

### 4. Login with Seeded Accounts

| Role         | Email                         | Password         |
| ------------ | ----------------------------- | ---------------- |
| Superadmin   | `superadmin@saas-starter.com` | `SuperAdmin123!` |
| Tenant Admin | `admin@demo-company.com`      | `Admin123!`      |
| Member       | `member@demo-company.com`     | `Member123!`     |

---

## 🔧 Environment Variables

### Backend (`backend/.env`)

| Variable                                              | Description                               | Example                                                      |
| ----------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------ |
| `NODE_ENV`                                            | Environment mode                          | `development`                                                |
| `PORT`                                                | API server port                           | `3000`                                                       |
| `APP_NAME`                                            | Application name                          | `SaaS Starter`                                               |
| `DATABASE_URL`                                        | PostgreSQL connection string              | `postgresql://user:pass@postgres:5432/saas_db?schema=public` |
| `REDIS_URL`                                           | Redis connection string                   | `redis://:pass@redis:6379`                                   |
| `JWT_ACCESS_SECRET`                                   | Secret for access tokens (min 32 chars)   | `change_me_...`                                              |
| `JWT_ACCESS_EXPIRY`                                   | Access token lifetime                     | `15m`                                                        |
| `JWT_REFRESH_SECRET`                                  | Secret for refresh tokens (min 32 chars)  | `change_me_...`                                              |
| `JWT_REFRESH_EXPIRY`                                  | Refresh token lifetime                    | `7d`                                                         |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | SMTP credentials for transactional emails | —                                                            |
| `SMTP_FROM`                                           | Sender email address                      | `noreply@saas-starter.com`                                   |
| `FRONTEND_URL`                                        | Used for generating invite/reset links    | `http://localhost:9000`                                      |

### Frontend (`frontend/.env`)

| Variable       | Description          | Example                        |
| -------------- | -------------------- | ------------------------------ |
| `VITE_API_URL` | Backend API base URL | `http://localhost:3000/api/v1` |
| `VITE_WS_URL`  | Socket.io server URL | `http://localhost:3000`        |

---

## 📡 API Endpoints

All endpoints are prefixed with `/api/v1`. Authenticated routes require `Authorization: Bearer <access_token>` header.

### Auth

| Method | Endpoint                | Auth          | Description                                |
| ------ | ----------------------- | ------------- | ------------------------------------------ |
| `POST` | `/auth/register`        | Public        | Register a new user                        |
| `POST` | `/auth/login`           | Public        | Login, returns access + refresh tokens     |
| `POST` | `/auth/refresh`         | Refresh token | Rotate refresh token, get new access token |
| `POST` | `/auth/logout`          | Required      | Revoke current refresh token               |
| `POST` | `/auth/forgot-password` | Public        | Request password reset link                |
| `POST` | `/auth/reset-password`  | Public        | Reset password with token                  |

### Tenants

| Method   | Endpoint                 | Auth          | Description                                 |
| -------- | ------------------------ | ------------- | ------------------------------------------- |
| `POST`   | `/tenants`               | Required      | Create a new tenant (creator becomes ADMIN) |
| `GET`    | `/tenants`               | Required      | List tenants the user belongs to            |
| `GET`    | `/tenants/:tenantId`     | ADMIN, MEMBER | Get tenant details                          |
| `PATCH`  | `/tenants/:tenantId`     | ADMIN         | Update tenant info                          |
| `DELETE` | `/tenants/:tenantId`     | ADMIN         | Delete a tenant                             |
| `POST`   | `/tenants/accept-invite` | Public        | Accept a tenant invitation                  |

### Tenant Members

| Method   | Endpoint                               | Auth          | Description         |
| -------- | -------------------------------------- | ------------- | ------------------- |
| `GET`    | `/tenants/:tenantId/members`           | ADMIN, MEMBER | List tenant members |
| `POST`   | `/tenants/:tenantId/members/invite`    | ADMIN         | Invite a new member |
| `PATCH`  | `/tenants/:tenantId/members/:memberId` | ADMIN         | Update member role  |
| `DELETE` | `/tenants/:tenantId/members/:memberId` | ADMIN         | Remove a member     |

> 📚 Full interactive API documentation available via Swagger at `/api/docs`.

---

## 📦 Standard Response Format

**Success:**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Success",
  "data": {}
}
```

**Error:**

```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation failed",
  "path": "/api/v1/auth/register",
  "timestamp": "2026-06-12T10:00:00.000Z"
}
```

---

## 🗺️ Database Schema Overview

User ──┬── TenantMember ──┬── Tenant
│ (role: ADMIN/ │
│ MEMBER + └── Role (custom) ──┬── RolePermission ── Permission
│ custom_role) │
├── RefreshToken └── (per tenant)
└── PasswordResetToken

---

## 📸 Screenshots

| Login                                     | Dashboard                                    | Tenant Members                           |
| ----------------------------------------- | -------------------------------------------- | ---------------------------------------- |
| ![Login Page](docs/screenshots/login.png) | ![Dashboard](docs/screenshots/dashboard.png) | ![Members](docs/screenshots/members.png) |

> _Screenshots coming soon — place images in `docs/screenshots/`._

---

## 🧩 Roadmap

- [ ] Email service integration (SMTP/Resend/SendGrid)
- [ ] Socket.io real-time notifications
- [ ] File upload (avatars, tenant logos) via S3/MinIO
- [ ] Audit log per tenant
- [ ] Subscription/billing module
- [ ] Unit & E2E test coverage

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome. Feel free to check the [issues page](https://github.com/MozesJr/saas-starter/issues).

---

## 📄 License

This project is licensed under the **MIT License**.

---

## 👤 Author

**Mozes Sapari**

- Master's Student in Computer Science, Universitas Gadjah Mada (UGM)
- Software Developer & DevOps Engineer
- GitHub: [@MozesJr](https://github.com/MozesJr)
