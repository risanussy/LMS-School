# Swagger Documentation Setup

API documentation menggunakan [swaggo](https://github.com/swaggo/swag) - auto-generate dari code comments.

## Quick Start

```bash
# 1. Install swag CLI (satu kali saja)
go install github.com/swaggo/swag/cmd/swag@latest

# 2. Generate docs dari code
make swagger

# 3. Jalankan server
go run cmd/api/main.go

# 4. Buka browser
curl http://localhost:8080/swagger/index.html
```

## Installation

```bash
# Install swag CLI
go install github.com/swaggo/swag/cmd/swag@latest

# Verify installation
swag --version
```

## Generate Docs

```bash
# Generate swagger.json dan swagger.yaml
make swagger

# Atau
make swag

# Atau manual
swag init -g cmd/api/main.go -o cmd/api/docs
```

Setelah generate, akan ada file baru:
- `cmd/api/docs/docs.go`
- `cmd/api/docs/swagger.json`
- `cmd/api/docs/swagger.yaml`

⚠️ **Note**: File docs perlu di-generate ulang setiap kali edit annotations di handler.

## Akses Swagger UI

Setelah server jalan, buka browser:

📚 **http://localhost:8080/swagger/index.html**

## Struktur Annotations

### General API Info (di main.go)

```go
// @title Go Boilerplate API
// @version 1.0.0
// @description Clean Architecture Go boilerplate
// @host localhost:8080
// @BasePath /api/v1
```

### Endpoint Annotations (di handler)

```go
// Create godoc
// @Summary Create a new todo
// @Description Create a new todo item
// @Tags todos
// @Accept json
// @Produce json
// @Param todo body domain.CreateTodoRequest true "Todo to create"
// @Success 201 {object} domain.TodoResponse
// @Failure 400 {object} map[string]string
// @Router /todos [post]
func (h *TodoHandler) Create(c *gin.Context) {
    // ... handler code
}
```

## Available Tags

- `@Summary` - Short description
- `@Description` - Detailed description
- `@Tags` - Group endpoints (shows in sidebar)
- `@Accept` - Request content type (json, xml, etc)
- `@Produce` - Response content type
- `@Param` - Path/query/body parameters
- `@Success` - Success response (code, type, description)
- `@Failure` - Error response (code, type, description)
- `@Router` - Endpoint path and method

## Param Types

```go
// Path param
// @Param id path string true "Todo ID"

// Query param
// @Param page query int false "Page number"

// Body param
// @Param todo body domain.CreateTodoRequest true "Todo data"

// Header param
// @Param Authorization header string true "Bearer token"
```

## Contoh Response Types

```go
// Single object
// @Success 200 {object} domain.TodoResponse

// Array
// @Success 200 {array} domain.TodoResponse

// With message
// @Success 200 {object} map[string]string

// Empty
// @Success 204 "No Content"
```

## Tips

1. **Always regenerate** docs setelah edit annotations: `make swagger`
2. **Check browser cache** kalau docs gak update (Ctrl+Shift+R)
3. **Examples** pakai `example:"value"` tag di struct fields
4. **Required fields** ditandai dengan `binding:"required"`

## Regenerating Docs

Setelah edit annotations, regenerate docs:

```bash
make swagger
```

Docs akan terupdate otomatis dengan endpoint baru.

## Troubleshooting

### Swag not found
```bash
# Pastikan $GOPATH/bin ada di PATH
export PATH=$PATH:$(go env GOPATH)/bin
```

### Generated docs empty
- Pastikan `// @Router` ada di setiap handler
- Check path di `main.go` (file yang ada `package main`)

### Changes not reflected
- Regenerate: `make swagger`
- Restart server
- Hard refresh browser
