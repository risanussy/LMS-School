// @title Aksara LMS API
// @version 1.0.0
// @description REST API untuk Aksara LMS (sekolah, pengguna, kelas, siswa, pengumuman, keuangan, absensi)
// @termsOfService http://swagger.io/terms/

// @contact.name API Support
// @contact.email support@example.com

// @license.name MIT
// @license.url https://opensource.org/licenses/MIT

// @host localhost:8080
// @BasePath /api/v1

// @securityDefinitions.apikey Bearer
// @in header
// @name Authorization
// @description Type "Bearer" followed by a space and JWT token.

package main

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/risanussy/lms-school/api/internal/config"
	"github.com/risanussy/lms-school/api/internal/database"
	"github.com/risanussy/lms-school/api/internal/handler"
	"github.com/risanussy/lms-school/api/internal/middleware"
	"github.com/risanussy/lms-school/api/internal/repository"
	"github.com/risanussy/lms-school/api/internal/service"

	"github.com/gin-gonic/gin"
	swaggerFiles "github.com/swaggo/files"
	ginSwagger "github.com/swaggo/gin-swagger"

	_ "github.com/risanussy/lms-school/api/cmd/api/docs"
)

func main() {
	if len(os.Args) > 1 && os.Args[1] == "migrate" {
		runMigrations()
		return
	}

	runServer()
}

func runServer() {
	// Load config
	cfg := config.Load()

	// Set gin mode
	if cfg.App.Env == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	// Initialize database
	db, err := database.NewPostgresConnection(cfg.Database)
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer db.Close()

	// Initialize repositories
	repos := repository.NewRepositories(db)

	// Initialize services
	services := service.NewServices(repos, cfg.JWT.Secret)

	// Initialize handlers
	todoHandler := handler.NewTodoHandler(services.Todo)
	authHandler := handler.NewAuthHandler(services.User, services.School, cfg.JWT.Secret)
	schoolHandler := handler.NewSchoolHandler(services.School)
	classHandler := handler.NewClassHandler(services.Class)
	studentHandler := handler.NewStudentHandler(services.Student)
	announcementHandler := handler.NewAnnouncementHandler(services.Announcement)
	invoiceHandler := handler.NewInvoiceHandler(services.Invoice)
	attendanceHandler := handler.NewAttendanceHandler(services.Attendance)
	adminHandler := handler.NewAdminHandler(db, services)

	// Setup router
	router := gin.Default()
	router.Use(middleware.CORS(cfg.CORS.Origins))

	// Health check
	router.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})

	// Swagger UI
	router.GET("/swagger/*any", ginSwagger.WrapHandler(swaggerFiles.Handler))

	// API routes
	api := router.Group("/api/v1")
	todoHandler.RegisterRoutes(api)
	authHandler.RegisterRoutes(api)
	schoolHandler.RegisterRoutes(api)
	classHandler.RegisterRoutes(api)
	studentHandler.RegisterRoutes(api)
	announcementHandler.RegisterRoutes(api)
	invoiceHandler.RegisterRoutes(api)
	attendanceHandler.RegisterRoutes(api)
	adminHandler.RegisterRoutes(api)

	// Create server
	srv := &http.Server{
		Addr:    ":" + cfg.App.Port,
		Handler: router,
	}

	// Start server in goroutine
	go func() {
		log.Printf("Server starting on port %s", cfg.App.Port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("Failed to start server: %v", err)
		}
	}()

	// Wait for interrupt signal
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Println("Shutting down server...")

	// Graceful shutdown
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	if err := srv.Shutdown(ctx); err != nil {
		log.Printf("Server forced to shutdown: %v", err)
	}

	log.Println("Server exited")
}

func runMigrations() {
	cfg := config.Load()

	// Connect to database
	db, err := database.NewPostgresConnection(cfg.Database)
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer db.Close()

	// Migration files
	migrationFiles := []string{
		"migrations/000_init.up.sql",
		"migrations/001_create_todos_table.up.sql",
		"migrations/002_create_lms_core.up.sql",
	}

	for _, migrationFile := range migrationFiles {
		content, err := os.ReadFile(migrationFile)
		if err != nil {
			log.Fatalf("Failed to read migration file %s: %v", migrationFile, err)
		}

		_, err = db.Exec(string(content))
		if err != nil {
			log.Printf("Warning: migration %s may have failed (possibly already applied): %v", migrationFile, err)
		} else {
			fmt.Printf("✓ Applied: %s\n", migrationFile)
		}
	}

	fmt.Println("\nAll migrations completed!")
}
