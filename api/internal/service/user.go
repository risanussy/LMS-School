package service

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/risanussy/lms-school/api/internal/domain"
	"github.com/risanussy/lms-school/api/internal/repository"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
)

// tokenTTL adalah masa berlaku JWT
const tokenTTL = 24 * time.Hour

// demoPassword adalah password default user demo
const demoPassword = "password123"

// UserService defines the user service interface
type UserService interface {
	Register(ctx context.Context, req domain.CreateUserRequest) (*domain.User, error)
	Login(ctx context.Context, req domain.LoginRequest) (*domain.LoginResponse, error)
	GetByID(ctx context.Context, id string) (*domain.User, error)
	List(ctx context.Context, req domain.ListUsersRequest) (*domain.ListUsersResponse, error)
	SeedDemo(ctx context.Context, schoolID uuid.UUID) ([]domain.User, error)
}

type userService struct {
	repo      repository.UserRepository
	jwtSecret string
}

// NewUserService creates a new user service
func NewUserService(repo repository.UserRepository, jwtSecret string) UserService {
	return &userService{repo: repo, jwtSecret: jwtSecret}
}

// Register creates a new user with a bcrypt-hashed password
func (s *userService) Register(ctx context.Context, req domain.CreateUserRequest) (*domain.User, error) {
	if !domain.IsValidRole(req.Role) {
		return nil, fmt.Errorf("role tidak valid: %w", domain.ErrInvalidInput)
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, fmt.Errorf("failed to hash password: %w", err)
	}

	now := time.Now()
	user := &domain.User{
		ID:           uuid.New(),
		SchoolID:     req.SchoolID,
		Email:        strings.ToLower(strings.TrimSpace(req.Email)),
		PasswordHash: string(hash),
		FullName:     req.FullName,
		Role:         req.Role,
		Phone:        req.Phone,
		IsActive:     true,
		CreatedAt:    now,
		UpdatedAt:    now,
	}

	if err := s.repo.Create(ctx, user); err != nil {
		return nil, err
	}
	return user, nil
}

// Login memverifikasi kredensial dan mengembalikan JWT
func (s *userService) Login(ctx context.Context, req domain.LoginRequest) (*domain.LoginResponse, error) {
	email := strings.ToLower(strings.TrimSpace(req.Email))

	user, err := s.repo.GetByEmail(ctx, email)
	if err != nil {
		if errors.Is(err, domain.ErrNotFound) {
			return nil, domain.ErrInvalidCredentials
		}
		return nil, err
	}

	if !user.IsActive {
		return nil, domain.ErrInvalidCredentials
	}
	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password)); err != nil {
		return nil, domain.ErrInvalidCredentials
	}

	token, err := s.generateToken(user)
	if err != nil {
		return nil, err
	}

	return &domain.LoginResponse{Token: token, User: *user}, nil
}

// generateToken membuat JWT dengan claims sub, role, email, school_id
func (s *userService) generateToken(user *domain.User) (string, error) {
	schoolID := ""
	if user.SchoolID != nil {
		schoolID = user.SchoolID.String()
	}

	now := time.Now()
	claims := jwt.MapClaims{
		"sub":       user.ID.String(),
		"role":      user.Role,
		"email":     user.Email,
		"school_id": schoolID,
		"iat":       now.Unix(),
		"exp":       now.Add(tokenTTL).Unix(),
	}

	token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString([]byte(s.jwtSecret))
	if err != nil {
		return "", fmt.Errorf("failed to sign token: %w", err)
	}
	return token, nil
}

// GetByID retrieves a user by ID
func (s *userService) GetByID(ctx context.Context, id string) (*domain.User, error) {
	userID, err := parseUUID(id, "user id")
	if err != nil {
		return nil, err
	}
	return s.repo.GetByID(ctx, userID)
}

// List retrieves users with pagination
func (s *userService) List(ctx context.Context, req domain.ListUsersRequest) (*domain.ListUsersResponse, error) {
	req.Normalize()
	if err := validateOptionalUUID(req.SchoolID, "school_id"); err != nil {
		return nil, err
	}

	users, total, err := s.repo.List(ctx, req)
	if err != nil {
		return nil, err
	}
	if users == nil {
		users = []domain.User{}
	}

	return &domain.ListUsersResponse{
		Users: users,
		Total: total,
		Page:  req.Page,
		Limit: req.Limit,
	}, nil
}

// SeedDemo membuat user demo (admin, guru, siswa, orang_tua) untuk sekolah tertentu.
// User yang sudah ada (email sama) dilewati. Password default: password123.
func (s *userService) SeedDemo(ctx context.Context, schoolID uuid.UUID) ([]domain.User, error) {
	demos := []struct {
		email, name, role string
	}{
		{"admin@aksara.sch.id", "Admin Aksara", domain.RoleAdmin},
		{"guru@aksara.sch.id", "Budi Santoso", domain.RoleGuru},
		{"siswa@aksara.sch.id", "Siti Aminah", domain.RoleSiswa},
		{"ortu@aksara.sch.id", "Ahmad Hidayat", domain.RoleOrangTua},
	}

	users := make([]domain.User, 0, len(demos))
	for _, d := range demos {
		existing, err := s.repo.GetByEmail(ctx, d.email)
		if err == nil {
			users = append(users, *existing)
			continue
		}
		if !errors.Is(err, domain.ErrNotFound) {
			return nil, err
		}

		sid := schoolID
		user, err := s.Register(ctx, domain.CreateUserRequest{
			SchoolID: &sid,
			Email:    d.email,
			Password: demoPassword,
			FullName: d.name,
			Role:     d.role,
		})
		if err != nil {
			return nil, err
		}
		users = append(users, *user)
	}

	return users, nil
}
