package repository

import (
	"context"

	"github.com/risanussy/lms-school/api/internal/domain"

	"github.com/google/uuid"
	"github.com/jmoiron/sqlx"
)

// UserRepository defines the interface for user data access
type UserRepository interface {
	Create(ctx context.Context, user *domain.User) error
	GetByEmail(ctx context.Context, email string) (*domain.User, error)
	GetByID(ctx context.Context, id uuid.UUID) (*domain.User, error)
	List(ctx context.Context, req domain.ListUsersRequest) ([]domain.User, int64, error)
}

type userRepository struct {
	db *sqlx.DB
}

// NewUserRepository creates a new user repository
func NewUserRepository(db *sqlx.DB) UserRepository {
	return &userRepository{db: db}
}

// Create inserts a new user
func (r *userRepository) Create(ctx context.Context, user *domain.User) error {
	query := `
		INSERT INTO users (id, school_id, email, password_hash, full_name, role, phone, is_active, created_at, updated_at)
		VALUES (:id, :school_id, :email, :password_hash, :full_name, :role, :phone, :is_active, :created_at, :updated_at)
	`

	if _, err := r.db.NamedExecContext(ctx, query, user); err != nil {
		return mapError(err, "failed to create user")
	}
	return nil
}

// GetByEmail retrieves a user by email
func (r *userRepository) GetByEmail(ctx context.Context, email string) (*domain.User, error) {
	var user domain.User
	if err := r.db.GetContext(ctx, &user, `SELECT * FROM users WHERE email = $1`, email); err != nil {
		return nil, mapError(err, "user")
	}
	return &user, nil
}

// GetByID retrieves a user by ID
func (r *userRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.User, error) {
	var user domain.User
	if err := r.db.GetContext(ctx, &user, `SELECT * FROM users WHERE id = $1`, id); err != nil {
		return nil, mapError(err, "user")
	}
	return &user, nil
}

// List retrieves users with pagination and filters
func (r *userRepository) List(ctx context.Context, req domain.ListUsersRequest) ([]domain.User, int64, error) {
	var users []domain.User
	f := &filterBuilder{}

	if req.SchoolID != "" {
		f.add("school_id = $%[1]d", req.SchoolID)
	}
	if req.Role != "" {
		f.add("role = $%[1]d", req.Role)
	}
	if req.Search != "" {
		f.add("(full_name ILIKE $%[1]d OR email ILIKE $%[1]d)", "%"+req.Search+"%")
	}

	total, err := listPaged(ctx, r.db, &users, "users", f, "created_at DESC", req.Limit, req.Offset())
	if err != nil {
		return nil, 0, err
	}
	return users, total, nil
}
