# Aksara — LMS Sekolah

Frontend **Next.js** + Backend **Golang (ION boilerplate)** + **PostgreSQL**.

## Struktur

```
.
├── src/          # Frontend Next.js
├── public/
└── api/          # Backend Gin + sqlx + Docker
```

## Frontend

```bash
npm install
npm run dev
```

## Backend (Golang + Postgres + Docker)

Ikuti aturan ION API Boilerplate (Clean Architecture).

```bash
cd api
cp .env.example .env
docker compose up -d --build
```

- Health: http://localhost:8080/health
- Swagger: http://localhost:8080/swagger/index.html
- Panduan lengkap: [api/README.md](api/README.md)

Tanpa Docker Desktop (API lokal + Postgres container saja):

```bash
cd api
docker compose up -d postgres
go mod download
go run cmd/api/main.go migrate
go run cmd/api/main.go
```

## Demo login API

```bash
curl -X POST http://localhost:8080/api/v1/auth/register-demo
curl -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@aksara.sch.id","password":"password123"}'
```

## Peran UI

| Peran | Route |
| --- | --- |
| Admin | `/admin` |
| Guru | `/guru` |
| Siswa | `/siswa` |
| Orang Tua | `/orang-tua` |
