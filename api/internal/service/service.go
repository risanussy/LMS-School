package service

import (
	"github.com/risanussy/lms-school/api/internal/repository"
)

// Services holds all service instances
type Services struct {
	Todo         TodoService
	School       SchoolService
	User         UserService
	Class        ClassService
	Student      StudentService
	Announcement AnnouncementService
	Invoice      InvoiceService
	Attendance   AttendanceService
}

// NewServices creates all services
func NewServices(repos *repository.Repositories, jwtSecret string) *Services {
	return &Services{
		Todo:         NewTodoService(repos.Todo),
		School:       NewSchoolService(repos.School),
		User:         NewUserService(repos.User, jwtSecret),
		Class:        NewClassService(repos.Class),
		Student:      NewStudentService(repos.Student),
		Announcement: NewAnnouncementService(repos.Announcement),
		Invoice:      NewInvoiceService(repos.Invoice),
		Attendance:   NewAttendanceService(repos.Attendance),
	}
}
