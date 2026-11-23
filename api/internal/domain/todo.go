package domain

import (
	"time"

	"github.com/google/uuid"
)

// Todo represents a simple todo item
type Todo struct {
	ID        uuid.UUID `json:"id" db:"id" example:"550e8400-e29b-41d4-a716-446655440000"`
	Title     string    `json:"title" db:"title" example:"Belajar Go"`
	Done      bool      `json:"done" db:"done" example:"false"`
	CreatedAt time.Time `json:"created_at" db:"created_at" example:"2024-01-15T10:30:00Z"`
	UpdatedAt time.Time `json:"updated_at" db:"updated_at" example:"2024-01-15T10:30:00Z"`
}

// CreateTodoRequest for creating a new todo
type CreateTodoRequest struct {
	Title string `json:"title" binding:"required,min=1,max=200" example:"Belajar Go"`
}

// UpdateTodoRequest for updating a todo
type UpdateTodoRequest struct {
	Title string `json:"title,omitempty" binding:"omitempty,min=1,max:200" example:"Belajar Go Lang"`
	Done  *bool  `json:"done,omitempty" example:"true"` // pointer so we can distinguish between false and not provided
}

// TodoResponse is the API response format
type TodoResponse struct {
	ID        string    `json:"id" example:"550e8400-e29b-41d4-a716-446655440000"`
	Title     string    `json:"title" example:"Belajar Go"`
	Done      bool      `json:"done" example:"false"`
	CreatedAt time.Time `json:"created_at" example:"2024-01-15T10:30:00Z"`
	UpdatedAt time.Time `json:"updated_at" example:"2024-01-15T10:30:00Z"`
}

// ToResponse converts Todo to TodoResponse
func (t *Todo) ToResponse() TodoResponse {
	return TodoResponse{
		ID:        t.ID.String(),
		Title:     t.Title,
		Done:      t.Done,
		CreatedAt: t.CreatedAt,
		UpdatedAt: t.UpdatedAt,
	}
}

// ListTodosRequest for listing todos with pagination
type ListTodosRequest struct {
	Page   int    `form:"page,default=1" binding:"min=1"`
	Limit  int    `form:"limit,default=10" binding:"min=1,max=100"`
	Done   *bool  `form:"done,omitempty"` // filter by done status
	Search string `form:"search,omitempty"` // search in title
}

// ListTodosResponse for paginated list
type ListTodosResponse struct {
	Todos []TodoResponse `json:"todos"`
	Total int64          `json:"total"`
	Page  int            `json:"page"`
	Limit int            `json:"limit"`
}
