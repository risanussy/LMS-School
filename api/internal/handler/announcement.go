package handler

import (
	"net/http"

	"github.com/risanussy/lms-school/api/internal/domain"
	"github.com/risanussy/lms-school/api/internal/service"

	"github.com/gin-gonic/gin"
)

// AnnouncementHandler handles announcement-related HTTP requests
type AnnouncementHandler struct {
	service service.AnnouncementService
}

// NewAnnouncementHandler creates a new announcement handler
func NewAnnouncementHandler(service service.AnnouncementService) *AnnouncementHandler {
	return &AnnouncementHandler{service: service}
}

// RegisterRoutes registers announcement routes
func (h *AnnouncementHandler) RegisterRoutes(router *gin.RouterGroup) {
	router.POST("/announcements", h.Create)
	router.GET("/announcements", h.List)
	router.GET("/announcements/:id", h.GetByID)
	router.PUT("/announcements/:id", h.Update)
	router.DELETE("/announcements/:id", h.Delete)
}

// Create godoc
// @Summary Create a new announcement
// @Description Create a new announcement
// @Tags announcements
// @Accept json
// @Produce json
// @Param announcement body domain.CreateAnnouncementRequest true "Announcement to create"
// @Success 201 {object} domain.Announcement
// @Failure 400 {object} domain.ErrorResponse
// @Failure 500 {object} domain.ErrorResponse
// @Router /announcements [post]
func (h *AnnouncementHandler) Create(c *gin.Context) {
	var req domain.CreateAnnouncementRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	announcement, err := h.service.Create(c.Request.Context(), req)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusCreated, announcement)
}

// GetByID godoc
// @Summary Get an announcement by ID
// @Description Get a single announcement by its ID
// @Tags announcements
// @Produce json
// @Param id path string true "Announcement ID"
// @Success 200 {object} domain.Announcement
// @Failure 400 {object} domain.ErrorResponse
// @Failure 404 {object} domain.ErrorResponse
// @Router /announcements/{id} [get]
func (h *AnnouncementHandler) GetByID(c *gin.Context) {
	announcement, err := h.service.GetByID(c.Request.Context(), c.Param("id"))
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, announcement)
}

// List godoc
// @Summary List all announcements
// @Description Get a paginated list of announcements with optional filters
// @Tags announcements
// @Produce json
// @Param page query int false "Page number (default: 1)"
// @Param limit query int false "Items per page (default: 10)"
// @Param school_id query string false "Filter by school ID"
// @Param audience query string false "Filter by audience"
// @Param search query string false "Search in title"
// @Success 200 {object} domain.ListAnnouncementsResponse
// @Failure 400 {object} domain.ErrorResponse
// @Failure 500 {object} domain.ErrorResponse
// @Router /announcements [get]
func (h *AnnouncementHandler) List(c *gin.Context) {
	var req domain.ListAnnouncementsRequest
	if err := c.ShouldBindQuery(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	announcements, err := h.service.List(c.Request.Context(), req)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, announcements)
}

// Update godoc
// @Summary Update an announcement
// @Description Update an announcement by ID
// @Tags announcements
// @Accept json
// @Produce json
// @Param id path string true "Announcement ID"
// @Param announcement body domain.UpdateAnnouncementRequest true "Announcement updates"
// @Success 200 {object} domain.Announcement
// @Failure 400 {object} domain.ErrorResponse
// @Failure 404 {object} domain.ErrorResponse
// @Failure 500 {object} domain.ErrorResponse
// @Router /announcements/{id} [put]
func (h *AnnouncementHandler) Update(c *gin.Context) {
	var req domain.UpdateAnnouncementRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	announcement, err := h.service.Update(c.Request.Context(), c.Param("id"), req)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, announcement)
}

// Delete godoc
// @Summary Delete an announcement
// @Description Delete an announcement by ID
// @Tags announcements
// @Param id path string true "Announcement ID"
// @Success 204 "No Content"
// @Failure 400 {object} domain.ErrorResponse
// @Failure 404 {object} domain.ErrorResponse
// @Failure 500 {object} domain.ErrorResponse
// @Router /announcements/{id} [delete]
func (h *AnnouncementHandler) Delete(c *gin.Context) {
	if err := h.service.Delete(c.Request.Context(), c.Param("id")); err != nil {
		respondError(c, err)
		return
	}

	c.Status(http.StatusNoContent)
}
