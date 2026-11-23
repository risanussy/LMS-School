package domain

import (
	"time"

	"github.com/google/uuid"
)

// Class represents a school class
type Class struct {
	ID                uuid.UUID  `json:"id" db:"id" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	SchoolID          uuid.UUID  `json:"school_id" db:"school_id" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	Name              string     `json:"name" db:"name" example:"X IPA 1"`
	GradeLevel        *string    `json:"grade_level,omitempty" db:"grade_level" example:"X"`
	HomeroomTeacherID *uuid.UUID `json:"homeroom_teacher_id,omitempty" db:"homeroom_teacher_id" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	AcademicYear      string     `json:"academic_year" db:"academic_year" example:"2025/2026"`
	CreatedAt         time.Time  `json:"created_at" db:"created_at" example:"2024-01-15T10:30:00Z"`
	UpdatedAt         time.Time  `json:"updated_at" db:"updated_at" example:"2024-01-15T10:30:00Z"`
}

// CreateClassRequest for creating a new class
type CreateClassRequest struct {
	SchoolID          uuid.UUID  `json:"school_id" binding:"required" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	Name              string     `json:"name" binding:"required,min=1,max=100" example:"X IPA 1"`
	GradeLevel        *string    `json:"grade_level,omitempty" binding:"omitempty,max=50" example:"X"`
	HomeroomTeacherID *uuid.UUID `json:"homeroom_teacher_id,omitempty" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	AcademicYear      string     `json:"academic_year,omitempty" binding:"omitempty,max=20" example:"2025/2026"`
}

// UpdateClassRequest for updating a class (semua field opsional)
type UpdateClassRequest struct {
	Name              *string    `json:"name,omitempty" binding:"omitempty,min=1,max=100" example:"X IPA 2"`
	GradeLevel        *string    `json:"grade_level,omitempty" binding:"omitempty,max=50" example:"X"`
	HomeroomTeacherID *uuid.UUID `json:"homeroom_teacher_id,omitempty" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	AcademicYear      *string    `json:"academic_year,omitempty" binding:"omitempty,max=20" example:"2025/2026"`
}

// ListClassesRequest for listing classes with pagination
type ListClassesRequest struct {
	PaginationRequest
	SchoolID string `form:"school_id,omitempty"` // filter sekolah
	Search   string `form:"search,omitempty"`    // cari di nama kelas
}

// ListClassesResponse for paginated list
type ListClassesResponse struct {
	Classes []Class `json:"classes"`
	Total   int64   `json:"total"`
	Page    int     `json:"page"`
	Limit   int     `json:"limit"`
}
