package handler

import (
	"net/http"

	"github.com/risanussy/lms-school/api/internal/domain"
	"github.com/risanussy/lms-school/api/internal/service"

	"github.com/gin-gonic/gin"
)

// SchoolHandler handles school-related HTTP requests
type SchoolHandler struct {
	service service.SchoolService
}

// NewSchoolHandler creates a new school handler
func NewSchoolHandler(service service.SchoolService) *SchoolHandler {
	return &SchoolHandler{service: service}
}

// RegisterRoutes registers school routes
func (h *SchoolHandler) RegisterRoutes(router *gin.RouterGroup) {
	router.POST("/schools", h.Create)
	router.GET("/schools", h.List)
	router.GET("/schools/:id", h.GetByID)
	router.PUT("/schools/:id", h.Update)
	router.DELETE("/schools/:id", h.Delete)
}

// Create godoc
// @Summary Create a new school
// @Description Create a new school
// @Tags schools
// @Accept json
// @Produce json
// @Param school body domain.CreateSchoolRequest true "School to create"
// @Success 201 {object} domain.School
// @Failure 400 {object} domain.ErrorResponse
// @Failure 409 {object} domain.ErrorResponse
// @Failure 500 {object} domain.ErrorResponse
// @Router /schools [post]
func (h *SchoolHandler) Create(c *gin.Context) {
	var req domain.CreateSchoolRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	school, err := h.service.Create(c.Request.Context(), req)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusCreated, school)
}

// GetByID godoc
// @Summary Get a school by ID
// @Description Get a single school by its ID
// @Tags schools
// @Produce json
// @Param id path string true "School ID"
// @Success 200 {object} domain.School
// @Failure 400 {object} domain.ErrorResponse
// @Failure 404 {object} domain.ErrorResponse
// @Router /schools/{id} [get]
func (h *SchoolHandler) GetByID(c *gin.Context) {
	school, err := h.service.GetByID(c.Request.Context(), c.Param("id"))
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, school)
}

// List godoc
// @Summary List all schools
// @Description Get a paginated list of schools with optional filters
// @Tags schools
// @Produce json
// @Param page query int false "Page number (default: 1)"
// @Param limit query int false "Items per page (default: 10)"
// @Param is_active query bool false "Filter by active status"
// @Param search query string false "Search in name or code"
// @Success 200 {object} domain.ListSchoolsResponse
// @Failure 400 {object} domain.ErrorResponse
// @Failure 500 {object} domain.ErrorResponse
// @Router /schools [get]
func (h *SchoolHandler) List(c *gin.Context) {
	var req domain.ListSchoolsRequest
	if err := c.ShouldBindQuery(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	schools, err := h.service.List(c.Request.Context(), req)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, schools)
}

// Update godoc
// @Summary Update a school
// @Description Update a school by ID
// @Tags schools
// @Accept json
// @Produce json
// @Param id path string true "School ID"
// @Param school body domain.UpdateSchoolRequest true "School updates"
// @Success 200 {object} domain.School
// @Failure 400 {object} domain.ErrorResponse
// @Failure 404 {object} domain.ErrorResponse
// @Failure 409 {object} domain.ErrorResponse
// @Failure 500 {object} domain.ErrorResponse
// @Router /schools/{id} [put]
func (h *SchoolHandler) Update(c *gin.Context) {
	var req domain.UpdateSchoolRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	school, err := h.service.Update(c.Request.Context(), c.Param("id"), req)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, school)
}

// Delete godoc
// @Summary Delete a school
// @Description Delete a school by ID
// @Tags schools
// @Param id path string true "School ID"
// @Success 204 "No Content"
// @Failure 400 {object} domain.ErrorResponse
// @Failure 404 {object} domain.ErrorResponse
// @Failure 500 {object} domain.ErrorResponse
// @Router /schools/{id} [delete]
func (h *SchoolHandler) Delete(c *gin.Context) {
	if err := h.service.Delete(c.Request.Context(), c.Param("id")); err != nil {
		respondError(c, err)
		return
	}

	c.Status(http.StatusNoContent)
}
