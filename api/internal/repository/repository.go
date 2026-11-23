package repository

import (
	"github.com/jmoiron/sqlx"
)

// Repositories holds all repository instances
type Repositories struct {
	Todo         TodoRepository
	School       SchoolRepository
	User         UserRepository
	Class        ClassRepository
	Student      StudentRepository
	Announcement AnnouncementRepository
	Invoice      InvoiceRepository
	Attendance   AttendanceRepository
}

// NewRepositories creates all repositories
func NewRepositories(db *sqlx.DB) *Repositories {
	return &Repositories{
		Todo:         NewTodoRepository(db),
		School:       NewSchoolRepository(db),
		User:         NewUserRepository(db),
		Class:        NewClassRepository(db),
		Student:      NewStudentRepository(db),
		Announcement: NewAnnouncementRepository(db),
		Invoice:      NewInvoiceRepository(db),
		Attendance:   NewAttendanceRepository(db),
	}
}
