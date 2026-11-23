# Aksara LMS API

Backend Golang untuk LMS Sekolah **Aksara**, mengikuti template **ION API Boilerplate**:

- **Database**: PostgreSQL (`sqlx`)
- **Pattern**: Clean Architecture + Repository Pattern  
  `HTTP → Handler → Service → Repository → PostgreSQL`
- **Framework**: Gin
- **Docs**: Swagger UI
- **Infra**: Docker Compose (Postgres + API)

## Struktur

```
api/
├── cmd/api/                 # Entry point + swagger docs
├── internal/
│   ├── config/
│   ├── database/
│   ├── domain/
│   ├── handler/
│   ├── middleware/
│   ├── repository/
│   └── service/
├── migrations/
├── docker-compose.yml
├── Dockerfile
├── Makefile
└── .env.example
```

## Quick Start (Docker)

```bash
cd api
cp .env.example .env

# Postgres + API
docker compose up -d --build

# Cek health
curl http://localhost:8080/health
```

Swagger: http://localhost:8080/swagger/index.html

## Quick Start (Local)

```bash
cd api
cp .env.example .env

# 1) Postgres saja
docker compose up -d postgres

# 2) Dependencies
go mod download

# 3) Migrasi
go run cmd/api/main.go migrate

# 4) Seed demo users (opsional)
curl -X POST http://localhost:8080/api/v1/auth/register-demo

# 5) Jalankan API
go run cmd/api/main.go
```

Atau pakai Makefile:

```bash
make docker-up
make migrate
make api
```

## Demo Accounts

Setelah `POST /api/v1/auth/register-demo`:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@aksara.sch.id | password123 |
| Guru | guru@aksara.sch.id | password123 |
| Siswa | siswa@aksara.sch.id | password123 |
| Orang Tua | ortu@aksara.sch.id | password123 |

Login:

```bash
curl -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@aksara.sch.id","password":"password123"}'
```

## API Endpoints (utama)

| Group | Endpoints |
|-------|-----------|
| Auth | `POST /auth/login`, `POST /auth/register`, `POST /auth/register-demo` |
| Schools | CRUD `/schools` |
| Classes | CRUD `/classes` |
| Students | CRUD `/students` |
| Announcements | CRUD `/announcements` |
| Invoices | `GET/POST /invoices`, `POST /invoices/:id/pay` |
| Attendance | `GET/POST /attendances` |
| Todos | CRUD `/todos` (contoh boilerplate) |

Base path: `/api/v1`

## Environment

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=lms_school
APP_PORT=8080
JWT_SECRET=aksara-dev-secret-change-me
CORS_ORIGINS=http://localhost:3000,http://localhost:3100
```

## Swagger

```bash
go install github.com/swaggo/swag/cmd/swag@latest
make swagger
```
