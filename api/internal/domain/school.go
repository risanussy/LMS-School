package domain

import (
	"time"

	"github.com/google/uuid"
)

// School represents a school (multi-sekolah / yayasan)
type School struct {
	ID        uuid.UUID `json:"id" db:"id" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	Name      string    `json:"name" db:"name" example:"SMA Aksara Nusantara"`
	Code      string    `json:"code" db:"code" example:"SMA-AKSARA"`
	Address   *string   `json:"address,omitempty" db:"address" example:"Jl. Merdeka No. 1, Jakarta"`
	IsActive  bool      `json:"is_active" db:"is_active" example:"true"`
	CreatedAt time.Time `json:"created_at" db:"created_at" example:"2024-01-15T10:30:00Z"`
	UpdatedAt time.Time `json:"updated_at" db:"updated_at" example:"2024-01-15T10:30:00Z"`
}

// CreateSchoolRequest for creating a new school
type CreateSchoolRequest struct {
	Name     string  `json:"name" binding:"required,min=1,max=200" example:"SMA Aksara Nusantara"`
	Code     string  `json:"code" binding:"required,min=1,max=50" example:"SMA-AKSARA"`
	Address  *string `json:"address,omitempty" example:"Jl. Merdeka No. 1, Jakarta"`
	IsActive *bool   `json:"is_active,omitempty" example:"true"`
}

// UpdateSchoolRequest for updating a school (semua field opsional)
type UpdateSchoolRequest struct {
	Name     *string `json:"name,omitempty" binding:"omitempty,min=1,max=200" example:"SMA Aksara Nusantara"`
	Code     *string `json:"code,omitempty" binding:"omitempty,min=1,max=50" example:"SMA-AKSARA"`
	Address  *string `json:"address,omitempty" example:"Jl. Merdeka No. 1, Jakarta"`
	IsActive *bool   `json:"is_active,omitempty" example:"true"`
}

// ListSchoolsRequest for listing schools with pagination
type ListSchoolsRequest struct {
	PaginationRequest
	IsActive *bool  `form:"is_active,omitempty"` // filter status aktif
	Search   string `form:"search,omitempty"`    // cari di nama / kode
}

// ListSchoolsResponse for paginated list
type ListSchoolsResponse struct {
	Schools []School `json:"schools"`
	Total   int64    `json:"total"`
	Page    int      `json:"page"`
	Limit   int      `json:"limit"`
}
