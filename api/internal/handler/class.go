package handler

import (
	"net/http"

	"github.com/risanussy/lms-school/api/internal/domain"
	"github.com/risanussy/lms-school/api/internal/service"

	"github.com/gin-gonic/gin"
)

// ClassHandler handles class-related HTTP requests
type ClassHandler struct {
	service service.ClassService
}

// NewClassHandler creates a new class handler
func NewClassHandler(service service.ClassService) *ClassHandler {
	return &ClassHandler{service: service}
}

// RegisterRoutes registers class routes
func (h *ClassHandler) RegisterRoutes(router *gin.RouterGroup) {
	router.POST("/classes", h.Create)
	router.GET("/classes", h.List)
	router.GET("/classes/:id", h.GetByID)
	router.PUT("/classes/:id", h.Update)
	router.DELETE("/classes/:id", h.Delete)
}

// Create godoc
// @Summary Create a new class
// @Description Create a new class
// @Tags classes
// @Accept json
// @Produce json
// @Param class body domain.CreateClassRequest true "Class to create"
// @Success 201 {object} domain.Class
// @Failure 400 {object} domain.ErrorResponse
// @Failure 500 {object} domain.ErrorResponse
// @Router /classes [post]
func (h *ClassHandler) Create(c *gin.Context) {
	var req domain.CreateClassRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	class, err := h.service.Create(c.Request.Context(), req)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusCreated, class)
}

// GetByID godoc
// @Summary Get a class by ID
// @Description Get a single class by its ID
// @Tags classes
// @Produce json
// @Param id path string true "Class ID"
// @Success 200 {object} domain.Class
// @Failure 400 {object} domain.ErrorResponse
// @Failure 404 {object} domain.ErrorResponse
// @Router /classes/{id} [get]
func (h *ClassHandler) GetByID(c *gin.Context) {
	class, err := h.service.GetByID(c.Request.Context(), c.Param("id"))
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, class)
}

// List godoc
// @Summary List all classes
// @Description Get a paginated list of classes with optional filters
// @Tags classes
// @Produce json
// @Param page query int false "Page number (default: 1)"
// @Param limit query int false "Items per page (default: 10)"
// @Param school_id query string false "Filter by school ID"
// @Param search query string false "Search in class name"
// @Success 200 {object} domain.ListClassesResponse
// @Failure 400 {object} domain.ErrorResponse
// @Failure 500 {object} domain.ErrorResponse
// @Router /classes [get]
func (h *ClassHandler) List(c *gin.Context) {
	var req domain.ListClassesRequest
	if err := c.ShouldBindQuery(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	classes, err := h.service.List(c.Request.Context(), req)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, classes)
}

// Update godoc
// @Summary Update a class
// @Description Update a class by ID
// @Tags classes
// @Accept json
// @Produce json
// @Param id path string true "Class ID"
// @Param class body domain.UpdateClassRequest true "Class updates"
// @Success 200 {object} domain.Class
// @Failure 400 {object} domain.ErrorResponse
// @Failure 404 {object} domain.ErrorResponse
// @Failure 500 {object} domain.ErrorResponse
// @Router /classes/{id} [put]
func (h *ClassHandler) Update(c *gin.Context) {
	var req domain.UpdateClassRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	class, err := h.service.Update(c.Request.Context(), c.Param("id"), req)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, class)
}

// Delete godoc
// @Summary Delete a class
// @Description Delete a class by ID
// @Tags classes
// @Param id path string true "Class ID"
// @Success 204 "No Content"
// @Failure 400 {object} domain.ErrorResponse
// @Failure 404 {object} domain.ErrorResponse
// @Failure 500 {object} domain.ErrorResponse
// @Router /classes/{id} [delete]
func (h *ClassHandler) Delete(c *gin.Context) {
	if err := h.service.Delete(c.Request.Context(), c.Param("id")); err != nil {
		respondError(c, err)
		return
	}

	c.Status(http.StatusNoContent)
}
