package domain

import (
	"time"

	"github.com/google/uuid"
)

// Metode absensi
const (
	AttendanceMethodManual = "Manual"
	AttendanceMethodQR     = "QR"
)

// Status absensi
const (
	AttendanceStatusPresent = "Hadir"
	AttendanceStatusPermit  = "Izin"
	AttendanceStatusSick    = "Sakit"
	AttendanceStatusAbsent  = "Alpa"
)

// Attendance represents a student attendance record
type Attendance struct {
	ID        uuid.UUID  `json:"id" db:"id" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	SchoolID  uuid.UUID  `json:"school_id" db:"school_id" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	StudentID uuid.UUID  `json:"student_id" db:"student_id" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	ClassID   *uuid.UUID `json:"class_id,omitempty" db:"class_id" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	Date      time.Time  `json:"date" db:"date" example:"2026-01-15T00:00:00Z"`
	Status    string     `json:"status" db:"status" enums:"Hadir,Izin,Sakit,Alpa" example:"Hadir"`
	Method    string     `json:"method" db:"method" enums:"Manual,QR" example:"Manual"`
	Notes     *string    `json:"notes,omitempty" db:"notes" example:"Terlambat 10 menit"`
	CreatedAt time.Time  `json:"created_at" db:"created_at" example:"2024-01-15T10:30:00Z"`
	UpdatedAt time.Time  `json:"updated_at" db:"updated_at" example:"2024-01-15T10:30:00Z"`
}

// CreateAttendanceRequest for recording attendance
type CreateAttendanceRequest struct {
	SchoolID  uuid.UUID  `json:"school_id" binding:"required" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	StudentID uuid.UUID  `json:"student_id" binding:"required" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	ClassID   *uuid.UUID `json:"class_id,omitempty" swaggertype:"string" example:"550e8400-e29b-41d4-a716-446655440000"`
	Date      string     `json:"date,omitempty" example:"2026-01-15"` // format YYYY-MM-DD, default hari ini
	Status    string     `json:"status,omitempty" binding:"omitempty,oneof=Hadir Izin Sakit Alpa" enums:"Hadir,Izin,Sakit,Alpa" example:"Hadir"`
	Method    string     `json:"method" binding:"required,oneof=Manual QR" enums:"Manual,QR" example:"Manual"`
	Notes     *string    `json:"notes,omitempty" example:"Terlambat 10 menit"`
}

// ListAttendancesRequest for listing attendances with pagination
type ListAttendancesRequest struct {
	PaginationRequest
	SchoolID  string `form:"school_id,omitempty"`  // filter sekolah
	ClassID   string `form:"class_id,omitempty"`   // filter kelas
	StudentID string `form:"student_id,omitempty"` // filter siswa
	Date      string `form:"date,omitempty"`       // filter tanggal YYYY-MM-DD
	Status    string `form:"status,omitempty" binding:"omitempty,oneof=Hadir Izin Sakit Alpa"`
}

// ListAttendancesResponse for paginated list
type ListAttendancesResponse struct {
	Attendances []Attendance `json:"attendances"`
	Total       int64        `json:"total"`
	Page        int          `json:"page"`
	Limit       int          `json:"limit"`
}
