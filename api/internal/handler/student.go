package handler

import (
	"net/http"

	"github.com/risanussy/lms-school/api/internal/domain"
	"github.com/risanussy/lms-school/api/internal/service"

	"github.com/gin-gonic/gin"
)

// StudentHandler handles student-related HTTP requests
type StudentHandler struct {
	service service.StudentService
}

// NewStudentHandler creates a new student handler
func NewStudentHandler(service service.StudentService) *StudentHandler {
	return &StudentHandler{service: service}
}

// RegisterRoutes registers student routes
func (h *StudentHandler) RegisterRoutes(router *gin.RouterGroup) {
	router.POST("/students", h.Create)
	router.GET("/students", h.List)
	router.GET("/students/:id", h.GetByID)
	router.PUT("/students/:id", h.Update)
	router.DELETE("/students/:id", h.Delete)
}

// Create godoc
// @Summary Create a new student
// @Description Create a new student
// @Tags students
// @Accept json
// @Produce json
// @Param student body domain.CreateStudentRequest true "Student to create"
// @Success 201 {object} domain.Student
// @Failure 400 {object} domain.ErrorResponse
// @Failure 409 {object} domain.ErrorResponse
// @Failure 500 {object} domain.ErrorResponse
// @Router /students [post]
func (h *StudentHandler) Create(c *gin.Context) {
	var req domain.CreateStudentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	student, err := h.service.Create(c.Request.Context(), req)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusCreated, student)
}

// GetByID godoc
// @Summary Get a student by ID
// @Description Get a single student by its ID
// @Tags students
// @Produce json
// @Param id path string true "Student ID"
// @Success 200 {object} domain.Student
// @Failure 400 {object} domain.ErrorResponse
// @Failure 404 {object} domain.ErrorResponse
// @Router /students/{id} [get]
func (h *StudentHandler) GetByID(c *gin.Context) {
	student, err := h.service.GetByID(c.Request.Context(), c.Param("id"))
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, student)
}

// List godoc
// @Summary List all students
// @Description Get a paginated list of students with optional filters
// @Tags students
// @Produce json
// @Param page query int false "Page number (default: 1)"
// @Param limit query int false "Items per page (default: 10)"
// @Param school_id query string false "Filter by school ID"
// @Param class_id query string false "Filter by class ID"
// @Param search query string false "Search in NIS or name"
// @Success 200 {object} domain.ListStudentsResponse
// @Failure 400 {object} domain.ErrorResponse
// @Failure 500 {object} domain.ErrorResponse
// @Router /students [get]
func (h *StudentHandler) List(c *gin.Context) {
	var req domain.ListStudentsRequest
	if err := c.ShouldBindQuery(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	students, err := h.service.List(c.Request.Context(), req)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, students)
}

// Update godoc
// @Summary Update a student
// @Description Update a student by ID
// @Tags students
// @Accept json
// @Produce json
// @Param id path string true "Student ID"
// @Param student body domain.UpdateStudentRequest true "Student updates"
// @Success 200 {object} domain.Student
// @Failure 400 {object} domain.ErrorResponse
// @Failure 404 {object} domain.ErrorResponse
// @Failure 409 {object} domain.ErrorResponse
// @Failure 500 {object} domain.ErrorResponse
// @Router /students/{id} [put]
func (h *StudentHandler) Update(c *gin.Context) {
	var req domain.UpdateStudentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	student, err := h.service.Update(c.Request.Context(), c.Param("id"), req)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, student)
}

// Delete godoc
// @Summary Delete a student
// @Description Delete a student by ID
// @Tags students
// @Param id path string true "Student ID"
// @Success 204 "No Content"
// @Failure 400 {object} domain.ErrorResponse
// @Failure 404 {object} domain.ErrorResponse
// @Failure 500 {object} domain.ErrorResponse
// @Router /students/{id} [delete]
func (h *StudentHandler) Delete(c *gin.Context) {
	if err := h.service.Delete(c.Request.Context(), c.Param("id")); err != nil {
		respondError(c, err)
		return
	}

	c.Status(http.StatusNoContent)
}
