package repository

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/risanussy/lms-school/api/internal/domain"

	"github.com/google/uuid"
	"github.com/jmoiron/sqlx"
)

// TodoRepository defines the interface for todo data access
type TodoRepository interface {
	Create(ctx context.Context, todo *domain.Todo) error
	GetByID(ctx context.Context, id uuid.UUID) (*domain.Todo, error)
	Update(ctx context.Context, todo *domain.Todo) error
	Delete(ctx context.Context, id uuid.UUID) error
	List(ctx context.Context, req domain.ListTodosRequest) ([]domain.Todo, int64, error)
}

// todoRepository implements TodoRepository
type todoRepository struct {
	db *sqlx.DB
}

// NewTodoRepository creates a new todo repository
func NewTodoRepository(db *sqlx.DB) TodoRepository {
	return &todoRepository{db: db}
}

// Create inserts a new todo
func (r *todoRepository) Create(ctx context.Context, todo *domain.Todo) error {
	query := `
		INSERT INTO todos (id, title, done, created_at, updated_at)
		VALUES (:id, :title, :done, :created_at, :updated_at)
		RETURNING id
	`

	rows, err := r.db.NamedQueryContext(ctx, query, todo)
	if err != nil {
		return fmt.Errorf("failed to create todo: %w", err)
	}
	defer rows.Close()

	return nil
}

// GetByID retrieves a todo by ID
func (r *todoRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.Todo, error) {
	var todo domain.Todo
	query := `SELECT * FROM todos WHERE id = $1`

	err := r.db.GetContext(ctx, &todo, query, id)
	if err != nil {
		return nil, fmt.Errorf("todo not found: %w", err)
	}

	return &todo, nil
}

// Update updates a todo
func (r *todoRepository) Update(ctx context.Context, todo *domain.Todo) error {
	todo.UpdatedAt = time.Now()

	query := `
		UPDATE todos 
		SET title = :title, done = :done, updated_at = :updated_at
		WHERE id = :id
	`

	result, err := r.db.NamedExecContext(ctx, query, todo)
	if err != nil {
		return fmt.Errorf("failed to update todo: %w", err)
	}

	rows, _ := result.RowsAffected()
	if rows == 0 {
		return fmt.Errorf("todo not found")
	}

	return nil
}

// Delete deletes a todo
func (r *todoRepository) Delete(ctx context.Context, id uuid.UUID) error {
	query := `DELETE FROM todos WHERE id = $1`

	result, err := r.db.ExecContext(ctx, query, id)
	if err != nil {
		return fmt.Errorf("failed to delete todo: %w", err)
	}

	rows, _ := result.RowsAffected()
	if rows == 0 {
		return fmt.Errorf("todo not found")
	}

	return nil
}

// List retrieves todos with pagination and filters
func (r *todoRepository) List(ctx context.Context, req domain.ListTodosRequest) ([]domain.Todo, int64, error) {
	var todos []domain.Todo
	var total int64

	// Build where clause
	var conditions []string
	var args []interface{}
	argCount := 0

	if req.Done != nil {
		argCount++
		conditions = append(conditions, fmt.Sprintf("done = $%d", argCount))
		args = append(args, *req.Done)
	}

	if req.Search != "" {
		argCount++
		conditions = append(conditions, fmt.Sprintf("title ILIKE $%d", argCount))
		args = append(args, "%"+req.Search+"%")
	}

	whereClause := ""
	if len(conditions) > 0 {
		whereClause = "WHERE " + strings.Join(conditions, " AND ")
	}

	// Get total count
	countQuery := fmt.Sprintf("SELECT COUNT(*) FROM todos %s", whereClause)
	err := r.db.GetContext(ctx, &total, countQuery, args...)
	if err != nil {
		return nil, 0, fmt.Errorf("failed to count todos: %w", err)
	}

	// Get todos with pagination
	argCount++
	offset := (req.Page - 1) * req.Limit
	
	query := fmt.Sprintf(`
		SELECT * FROM todos 
		%s
		ORDER BY created_at DESC
		LIMIT $%d OFFSET $%d
	`, whereClause, argCount, argCount+1)

	args = append(args, req.Limit, offset)
	err = r.db.SelectContext(ctx, &todos, query, args...)
	if err != nil {
		return nil, 0, fmt.Errorf("failed to list todos: %w", err)
	}

	return todos, total, nil
}
