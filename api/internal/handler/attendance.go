package handler

import (
	"net/http"

	"github.com/risanussy/lms-school/api/internal/domain"
	"github.com/risanussy/lms-school/api/internal/service"

	"github.com/gin-gonic/gin"
)

// AttendanceHandler handles attendance-related HTTP requests
type AttendanceHandler struct {
	service service.AttendanceService
}

// NewAttendanceHandler creates a new attendance handler
func NewAttendanceHandler(service service.AttendanceService) *AttendanceHandler {
	return &AttendanceHandler{service: service}
}

// RegisterRoutes registers attendance routes
func (h *AttendanceHandler) RegisterRoutes(router *gin.RouterGroup) {
	router.POST("/attendances", h.Create)
	router.GET("/attendances", h.List)
}

// Create godoc
// @Summary Record attendance
// @Description Record a student attendance (method Manual or QR)
// @Tags attendances
// @Accept json
// @Produce json
// @Param attendance body domain.CreateAttendanceRequest true "Attendance to record"
// @Success 201 {object} domain.Attendance
// @Failure 400 {object} domain.ErrorResponse
// @Failure 409 {object} domain.ErrorResponse
// @Failure 500 {object} domain.ErrorResponse
// @Router /attendances [post]
func (h *AttendanceHandler) Create(c *gin.Context) {
	var req domain.CreateAttendanceRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	attendance, err := h.service.Create(c.Request.Context(), req)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusCreated, attendance)
}

// List godoc
// @Summary List attendances
// @Description Get a paginated list of attendances with optional filters
// @Tags attendances
// @Produce json
// @Param page query int false "Page number (default: 1)"
// @Param limit query int false "Items per page (default: 10)"
// @Param school_id query string false "Filter by school ID"
// @Param class_id query string false "Filter by class ID"
// @Param student_id query string false "Filter by student ID"
// @Param date query string false "Filter by date (YYYY-MM-DD)"
// @Param status query string false "Filter by status (Hadir, Izin, Sakit, Alpa)"
// @Success 200 {object} domain.ListAttendancesResponse
// @Failure 400 {object} domain.ErrorResponse
// @Failure 500 {object} domain.ErrorResponse
// @Router /attendances [get]
func (h *AttendanceHandler) List(c *gin.Context) {
	var req domain.ListAttendancesRequest
	if err := c.ShouldBindQuery(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	attendances, err := h.service.List(c.Request.Context(), req)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, attendances)
}
