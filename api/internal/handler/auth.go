package handler

import (
	"net/http"

	"github.com/risanussy/lms-school/api/internal/domain"
	"github.com/risanussy/lms-school/api/internal/service"

	"github.com/gin-gonic/gin"
)

// AuthHandler handles authentication-related HTTP requests
type AuthHandler struct {
	users   service.UserService
	schools service.SchoolService
}

// NewAuthHandler creates a new auth handler
func NewAuthHandler(users service.UserService, schools service.SchoolService) *AuthHandler {
	return &AuthHandler{users: users, schools: schools}
}

// RegisterRoutes registers auth routes
func (h *AuthHandler) RegisterRoutes(router *gin.RouterGroup) {
	router.POST("/auth/login", h.Login)
	router.POST("/auth/register", h.Register)
	router.POST("/auth/register-demo", h.RegisterDemo)
}

// DemoSeedResponse is returned after seeding demo users
type DemoSeedResponse struct {
	School   domain.School `json:"school"`
	Users    []domain.User `json:"users"`
	Password string        `json:"password" example:"password123"`
}

// Login godoc
// @Summary Login
// @Description Authenticate with email and password, returns a JWT token
// @Tags auth
// @Accept json
// @Produce json
// @Param credentials body domain.LoginRequest true "Login credentials"
// @Success 200 {object} domain.LoginResponse
// @Failure 400 {object} domain.ErrorResponse
// @Failure 401 {object} domain.ErrorResponse
// @Router /auth/login [post]
func (h *AuthHandler) Login(c *gin.Context) {
	var req domain.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	res, err := h.users.Login(c.Request.Context(), req)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusOK, res)
}

// Register godoc
// @Summary Register a user
// @Description Create a new user (admin, guru, siswa, orang_tua)
// @Tags auth
// @Accept json
// @Produce json
// @Param user body domain.CreateUserRequest true "User to create"
// @Success 201 {object} domain.User
// @Failure 400 {object} domain.ErrorResponse
// @Failure 409 {object} domain.ErrorResponse
// @Failure 500 {object} domain.ErrorResponse
// @Router /auth/register [post]
func (h *AuthHandler) Register(c *gin.Context) {
	var req domain.CreateUserRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	user, err := h.users.Register(c.Request.Context(), req)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusCreated, user)
}

// RegisterDemo godoc
// @Summary Seed demo users
// @Description Create a demo school plus demo users (admin, guru, siswa, orang_tua). Idempotent; for development seeding only.
// @Tags auth
// @Produce json
// @Success 201 {object} DemoSeedResponse
// @Failure 500 {object} domain.ErrorResponse
// @Router /auth/register-demo [post]
func (h *AuthHandler) RegisterDemo(c *gin.Context) {
	school, err := h.schools.EnsureDemo(c.Request.Context())
	if err != nil {
		respondError(c, err)
		return
	}

	users, err := h.users.SeedDemo(c.Request.Context(), school.ID)
	if err != nil {
		respondError(c, err)
		return
	}

	c.JSON(http.StatusCreated, DemoSeedResponse{
		School:   *school,
		Users:    users,
		Password: "password123",
	})
}
