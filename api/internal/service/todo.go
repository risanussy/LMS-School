package service

import (
	"github.com/risanussy/lms-school/api/internal/domain"
	"github.com/risanussy/lms-school/api/internal/repository"
	"context"
	"fmt"
	"time"

	"github.com/google/uuid"
)

// TodoService defines the todo service interface
type TodoService interface {
	Create(ctx context.Context, req domain.CreateTodoRequest) (*domain.TodoResponse, error)
	GetByID(ctx context.Context, id string) (*domain.TodoResponse, error)
	Update(ctx context.Context, id string, req domain.UpdateTodoRequest) (*domain.TodoResponse, error)
	Delete(ctx context.Context, id string) error
	List(ctx context.Context, req domain.ListTodosRequest) (*domain.ListTodosResponse, error)
}

// todoService implements TodoService
type todoService struct {
	repo repository.TodoRepository
}

// NewTodoService creates a new todo service
func NewTodoService(repo repository.TodoRepository) TodoService {
	return &todoService{repo: repo}
}

// Create creates a new todo
func (s *todoService) Create(ctx context.Context, req domain.CreateTodoRequest) (*domain.TodoResponse, error) {
	todo := &domain.Todo{
		ID:        uuid.New(),
		Title:     req.Title,
		Done:      false,
		CreatedAt: time.Now(),
		UpdatedAt: time.Now(),
	}

	if err := s.repo.Create(ctx, todo); err != nil {
		return nil, fmt.Errorf("failed to create todo: %w", err)
	}

	response := todo.ToResponse()
	return &response, nil
}

// GetByID retrieves a todo by ID
func (s *todoService) GetByID(ctx context.Context, id string) (*domain.TodoResponse, error) {
	todoID, err := uuid.Parse(id)
	if err != nil {
		return nil, fmt.Errorf("invalid todo id: %w", err)
	}

	todo, err := s.repo.GetByID(ctx, todoID)
	if err != nil {
		return nil, fmt.Errorf("failed to get todo: %w", err)
	}

	response := todo.ToResponse()
	return &response, nil
}

// Update updates a todo
func (s *todoService) Update(ctx context.Context, id string, req domain.UpdateTodoRequest) (*domain.TodoResponse, error) {
	todoID, err := uuid.Parse(id)
	if err != nil {
		return nil, fmt.Errorf("invalid todo id: %w", err)
	}

	// Get existing todo
	todo, err := s.repo.GetByID(ctx, todoID)
	if err != nil {
		return nil, fmt.Errorf("failed to get todo: %w", err)
	}

	// Update fields if provided
	if req.Title != "" {
		todo.Title = req.Title
	}
	if req.Done != nil {
		todo.Done = *req.Done
	}

	if err := s.repo.Update(ctx, todo); err != nil {
		return nil, fmt.Errorf("failed to update todo: %w", err)
	}

	response := todo.ToResponse()
	return &response, nil
}

// Delete deletes a todo
func (s *todoService) Delete(ctx context.Context, id string) error {
	todoID, err := uuid.Parse(id)
	if err != nil {
		return fmt.Errorf("invalid todo id: %w", err)
	}

	if err := s.repo.Delete(ctx, todoID); err != nil {
		return fmt.Errorf("failed to delete todo: %w", err)
	}

	return nil
}

// List retrieves todos with pagination
func (s *todoService) List(ctx context.Context, req domain.ListTodosRequest) (*domain.ListTodosResponse, error) {
	todos, total, err := s.repo.List(ctx, req)
	if err != nil {
		return nil, fmt.Errorf("failed to list todos: %w", err)
	}

	responses := make([]domain.TodoResponse, len(todos))
	for i, todo := range todos {
		responses[i] = todo.ToResponse()
	}

	return &domain.ListTodosResponse{
		Todos: responses,
		Total: total,
		Page:  req.Page,
		Limit: req.Limit,
	}, nil
}
