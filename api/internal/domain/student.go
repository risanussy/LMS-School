package domain

import (
	"time"

	"github.com/google/uuid"
)

// Status siswa default
const StudentStatusActive = "Aktif"

// Student represents a student
type Student struct {
	ID           uuid.UUID  `json:"id" db:"id" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	SchoolID     uuid.UUID  `json:"school_id" db:"school_id" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	UserID       *uuid.UUID `json:"user_id,omitempty" db:"user_id" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	ClassID      *uuid.UUID `json:"class_id,omitempty" db:"class_id" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	ParentUserID *uuid.UUID `json:"parent_user_id,omitempty" db:"parent_user_id" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	NIS          string     `json:"nis" db:"nis" example:"2025001"`
	FullName     string     `json:"full_name" db:"full_name" example:"Siti Aminah"`
	Status       string     `json:"status" db:"status" example:"Aktif"`
	CreatedAt    time.Time  `json:"created_at" db:"created_at" example:"2024-01-15T10:30:00Z"`
	UpdatedAt    time.Time  `json:"updated_at" db:"updated_at" example:"2024-01-15T10:30:00Z"`
}

// CreateStudentRequest for creating a new student
type CreateStudentRequest struct {
	SchoolID     uuid.UUID  `json:"school_id" binding:"required" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	UserID       *uuid.UUID `json:"user_id,omitempty" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	ClassID      *uuid.UUID `json:"class_id,omitempty" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	ParentUserID *uuid.UUID `json:"parent_user_id,omitempty" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	NIS          string     `json:"nis" binding:"required,min=1,max=50" example:"2025001"`
	FullName     string     `json:"full_name" binding:"required,min=1,max=200" example:"Siti Aminah"`
	Status       string     `json:"status,omitempty" binding:"omitempty,max=20" example:"Aktif"`
}

// UpdateStudentRequest for updating a student (semua field opsional)
type UpdateStudentRequest struct {
	UserID       *uuid.UUID `json:"user_id,omitempty" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	ClassID      *uuid.UUID `json:"class_id,omitempty" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	ParentUserID *uuid.UUID `json:"parent_user_id,omitempty" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	NIS          *string    `json:"nis,omitempty" binding:"omitempty,min=1,max=50" example:"2025001"`
	FullName     *string    `json:"full_name,omitempty" binding:"omitempty,min=1,max=200" example:"Siti Aminah"`
	Status       *string    `json:"status,omitempty" binding:"omitempty,min=1,max=20" example:"Aktif"`
}

// ListStudentsRequest for listing students with pagination
type ListStudentsRequest struct {
	PaginationRequest
	SchoolID string `form:"school_id,omitempty"` // filter sekolah
	ClassID  string `form:"class_id,omitempty"`  // filter kelas
	Search   string `form:"search,omitempty"`    // cari di NIS / nama
}

// ListStudentsResponse for paginated list
type ListStudentsResponse struct {
	Students []Student `json:"students"`
	Total    int64     `json:"total"`
	Page     int       `json:"page"`
	Limit    int       `json:"limit"`
}
