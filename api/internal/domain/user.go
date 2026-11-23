package domain

import (
	"time"

	"github.com/google/uuid"
)

// Role pengguna
const (
	RoleAdmin    = "admin"
	RoleGuru     = "guru"
	RoleSiswa    = "siswa"
	RoleOrangTua = "orang_tua"
)

// IsValidRole memeriksa apakah role termasuk admin|guru|siswa|orang_tua
func IsValidRole(role string) bool {
	switch role {
	case RoleAdmin, RoleGuru, RoleSiswa, RoleOrangTua:
		return true
	}
	return false
}

// User represents an application user
type User struct {
	ID           uuid.UUID  `json:"id" db:"id" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	SchoolID     *uuid.UUID `json:"school_id,omitempty" db:"school_id" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	Email        string     `json:"email" db:"email" example:"guru@aksara.sch.id"`
	PasswordHash string     `json:"-" db:"password_hash"`
	FullName     string     `json:"full_name" db:"full_name" example:"Budi Santoso"`
	Role         string     `json:"role" db:"role" enums:"admin,guru,siswa,orang_tua" example:"guru"`
	Phone        *string    `json:"phone,omitempty" db:"phone" example:"081234567890"`
	IsActive     bool       `json:"is_active" db:"is_active" example:"true"`
	CreatedAt    time.Time  `json:"created_at" db:"created_at" example:"2024-01-15T10:30:00Z"`
	UpdatedAt    time.Time  `json:"updated_at" db:"updated_at" example:"2024-01-15T10:30:00Z"`
}

// LoginRequest for user login
type LoginRequest struct {
	Email    string `json:"email" binding:"required,email" example:"admin@aksara.sch.id"`
	Password string `json:"password" binding:"required,min=6" example:"password123"`
}

// LoginResponse berisi JWT token dan data user
type LoginResponse struct {
	Token string `json:"token" example:"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."`
	User  User   `json:"user"`
}

// CreateUserRequest for registering a new user
type CreateUserRequest struct {
	SchoolID *uuid.UUID `json:"school_id,omitempty" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	Email    string     `json:"email" binding:"required,email,max=255" example:"guru@aksara.sch.id"`
	Password string     `json:"password" binding:"required,min=6,max=72" example:"password123"`
	FullName string     `json:"full_name" binding:"required,min=1,max=200" example:"Budi Santoso"`
	Role     string     `json:"role" binding:"required,oneof=admin guru siswa orang_tua" enums:"admin,guru,siswa,orang_tua" example:"guru"`
	Phone    *string    `json:"phone,omitempty" example:"081234567890"`
}

// ListUsersRequest for listing users with pagination
type ListUsersRequest struct {
	PaginationRequest
	SchoolID string `form:"school_id,omitempty"` // filter sekolah
	Role     string `form:"role,omitempty" binding:"omitempty,oneof=admin guru siswa orang_tua"`
	Search   string `form:"search,omitempty"` // cari di nama / email
}

// ListUsersResponse for paginated list
type ListUsersResponse struct {
	Users []User `json:"users"`
	Total int64  `json:"total"`
	Page  int    `json:"page"`
	Limit int    `json:"limit"`
}
