package handler

import (
	"context"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/jmoiron/sqlx"
	"github.com/risanussy/lms-school/api/internal/domain"
	"github.com/risanussy/lms-school/api/internal/service"
)

// AdminHandler bridges /admin/* and /subjects endpoints expected by the UI.
type AdminHandler struct {
	db       *sqlx.DB
	services *service.Services
}

func NewAdminHandler(db *sqlx.DB, services *service.Services) *AdminHandler {
	return &AdminHandler{db: db, services: services}
}

func (h *AdminHandler) RegisterRoutes(router *gin.RouterGroup) {
	router.GET("/subjects", h.ListSubjects)

	admin := router.Group("/admin")
	admin.GET("/dashboard", h.Dashboard)

	admin.GET("/students", h.ListStudents)
	admin.POST("/students", h.CreateStudent)
	admin.PUT("/students/:id", h.UpdateStudent)
	admin.DELETE("/students/:id", h.DeleteStudent)

	admin.GET("/teachers", h.ListUsersByRole("guru"))
	admin.POST("/teachers", h.CreateUserWithRole("guru"))
	admin.PUT("/teachers/:id", h.UpdateUser)
	admin.DELETE("/teachers/:id", h.DeleteUser)

	admin.GET("/parents", h.ListUsersByRole("orang_tua"))
	admin.POST("/parents", h.CreateUserWithRole("orang_tua"))
	admin.PUT("/parents/:id", h.UpdateUser)
	admin.DELETE("/parents/:id", h.DeleteUser)

	admin.GET("/classes", h.ListClasses)
	admin.POST("/classes", h.CreateClass)
	admin.PUT("/classes/:id", h.UpdateClass)
	admin.DELETE("/classes/:id", h.DeleteClass)

	admin.GET("/announcements", h.ListAnnouncements)
	admin.POST("/announcements", h.CreateAnnouncement)
	admin.PUT("/announcements/:id", h.UpdateAnnouncement)
	admin.DELETE("/announcements/:id", h.DeleteAnnouncement)

	admin.GET("/schools", h.ListSchools)
	admin.GET("/attendances", h.ListAttendances)
	admin.GET("/finance", h.FinanceSummary)
	admin.GET("/exams", h.ListExams)
}

func (h *AdminHandler) resolveSchoolID(ctx context.Context, provided uuid.UUID) (uuid.UUID, error) {
	if provided != uuid.Nil {
		return provided, nil
	}
	var id uuid.UUID
	if err := h.db.GetContext(ctx, &id, `SELECT id FROM schools ORDER BY created_at ASC LIMIT 1`); err == nil {
		return id, nil
	}
	school, err := h.services.School.EnsureDemo(ctx)
	if err != nil {
		return uuid.Nil, err
	}
	return school.ID, nil
}

func (h *AdminHandler) Dashboard(c *gin.Context) {
	ctx := c.Request.Context()

	var totalStudents, totalTeachers, totalParents, totalClasses int
	_ = h.db.GetContext(ctx, &totalStudents, `SELECT COUNT(*) FROM students`)
	_ = h.db.GetContext(ctx, &totalTeachers, `SELECT COUNT(*) FROM users WHERE role = 'guru'`)
	_ = h.db.GetContext(ctx, &totalParents, `SELECT COUNT(*) FROM users WHERE role = 'orang_tua'`)
	_ = h.db.GetContext(ctx, &totalClasses, `SELECT COUNT(*) FROM classes`)

	var hadir, izin, sakit, alpa int
	_ = h.db.GetContext(ctx, &hadir, `SELECT COUNT(*) FROM attendances WHERE status = 'Hadir'`)
	_ = h.db.GetContext(ctx, &izin, `SELECT COUNT(*) FROM attendances WHERE status = 'Izin'`)
	_ = h.db.GetContext(ctx, &sakit, `SELECT COUNT(*) FROM attendances WHERE status = 'Sakit'`)
	_ = h.db.GetContext(ctx, &alpa, `SELECT COUNT(*) FROM attendances WHERE status = 'Alpa'`)

	annRes, _ := h.services.Announcement.List(ctx, domain.ListAnnouncementsRequest{
		PaginationRequest: domain.PaginationRequest{Page: 1, Limit: 5},
	})

	var recent []domain.Announcement
	if annRes != nil {
		recent = annRes.Announcements
	}

	c.JSON(http.StatusOK, gin.H{
		"stats": gin.H{
			"total_students": totalStudents,
			"total_teachers": totalTeachers,
			"total_parents":  totalParents,
			"total_classes":  totalClasses,
		},
		"attendance_summary": gin.H{
			"hadir_count": hadir,
			"izin_count":  izin,
			"sakit_count": sakit,
			"alpa_count":  alpa,
		},
		"recent_activities": recent,
	})
}

type adminStudentRow struct {
	domain.Student
	ClassName  *string `json:"class_name,omitempty" db:"class_name"`
	ParentName *string `json:"parent_name,omitempty" db:"parent_name"`
}

func (h *AdminHandler) ListStudents(c *gin.Context) {
	var req domain.ListStudentsRequest
	if err := c.ShouldBindQuery(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	res, err := h.services.Student.List(c.Request.Context(), req)
	if err != nil {
		respondError(c, err)
		return
	}

	classNames := map[uuid.UUID]string{}
	if cls, err := h.services.Class.List(c.Request.Context(), domain.ListClassesRequest{
		PaginationRequest: domain.PaginationRequest{Page: 1, Limit: 100},
	}); err == nil {
		for _, cl := range cls.Classes {
			classNames[cl.ID] = cl.Name
		}
	}

	parentNames := map[uuid.UUID]string{}
	if pars, err := h.services.User.List(c.Request.Context(), domain.ListUsersRequest{
		PaginationRequest: domain.PaginationRequest{Page: 1, Limit: 100},
		Role:              "orang_tua",
	}); err == nil {
		for _, p := range pars.Users {
			parentNames[p.ID] = p.FullName
		}
	}

	items := make([]adminStudentRow, 0, len(res.Students))
	for _, s := range res.Students {
		row := adminStudentRow{Student: s}
		if s.ClassID != nil {
			if name, ok := classNames[*s.ClassID]; ok {
				row.ClassName = &name
			}
		}
		if s.ParentUserID != nil {
			if name, ok := parentNames[*s.ParentUserID]; ok {
				row.ParentName = &name
			}
		}
		items = append(items, row)
	}

	c.JSON(http.StatusOK, gin.H{
		"students": items,
		"total":    res.Total,
		"page":     res.Page,
		"limit":    res.Limit,
	})
}

func (h *AdminHandler) CreateStudent(c *gin.Context) {
	var body struct {
		SchoolID     uuid.UUID  `json:"school_id"`
		ClassID      *uuid.UUID `json:"class_id"`
		ParentID     *uuid.UUID `json:"parent_id"`
		ParentUserID *uuid.UUID `json:"parent_user_id"`
		NIS          string     `json:"nis" binding:"required"`
		FullName     string     `json:"full_name" binding:"required"`
		Status       string     `json:"status"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	schoolID, err := h.resolveSchoolID(c.Request.Context(), body.SchoolID)
	if err != nil {
		respondError(c, err)
		return
	}
	parentID := body.ParentUserID
	if parentID == nil {
		parentID = body.ParentID
	}
	student, err := h.services.Student.Create(c.Request.Context(), domain.CreateStudentRequest{
		SchoolID:     schoolID,
		ClassID:      body.ClassID,
		ParentUserID: parentID,
		NIS:          body.NIS,
		FullName:     body.FullName,
		Status:       body.Status,
	})
	if err != nil {
		respondError(c, err)
		return
	}
	c.JSON(http.StatusCreated, student)
}

func (h *AdminHandler) UpdateStudent(c *gin.Context) {
	var req domain.UpdateStudentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	student, err := h.services.Student.Update(c.Request.Context(), c.Param("id"), req)
	if err != nil {
		respondError(c, err)
		return
	}
	c.JSON(http.StatusOK, student)
}

func (h *AdminHandler) DeleteStudent(c *gin.Context) {
	if err := h.services.Student.Delete(c.Request.Context(), c.Param("id")); err != nil {
		respondError(c, err)
		return
	}
	c.Status(http.StatusNoContent)
}

func (h *AdminHandler) ListUsersByRole(role string) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req domain.ListUsersRequest
		if err := c.ShouldBindQuery(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
		req.Role = role
		res, err := h.services.User.List(c.Request.Context(), req)
		if err != nil {
			respondError(c, err)
			return
		}
		c.JSON(http.StatusOK, gin.H{
			"data":  res.Users,
			"total": res.Total,
			"page":  res.Page,
			"limit": res.Limit,
		})
	}
}

func (h *AdminHandler) CreateUserWithRole(role string) gin.HandlerFunc {
	return func(c *gin.Context) {
		var body struct {
			SchoolID uuid.UUID `json:"school_id"`
			Email    string    `json:"email" binding:"required,email"`
			Password string    `json:"password"`
			FullName string    `json:"full_name" binding:"required"`
			Phone    *string   `json:"phone"`
		}
		if err := c.ShouldBindJSON(&body); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
		schoolID, err := h.resolveSchoolID(c.Request.Context(), body.SchoolID)
		if err != nil {
			respondError(c, err)
			return
		}
		pw := body.Password
		if pw == "" {
			pw = "password123"
		}
		user, err := h.services.User.Register(c.Request.Context(), domain.CreateUserRequest{
			SchoolID: &schoolID,
			Email:    body.Email,
			Password: pw,
			FullName: body.FullName,
			Role:     role,
			Phone:    body.Phone,
		})
		if err != nil {
			respondError(c, err)
			return
		}
		c.JSON(http.StatusCreated, user)
	}
}

func (h *AdminHandler) UpdateUser(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID tidak valid"})
		return
	}
	var body struct {
		FullName *string `json:"full_name"`
		Email    *string `json:"email"`
		Phone    *string `json:"phone"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	_, err = h.db.ExecContext(c.Request.Context(),
		`UPDATE users SET full_name = COALESCE($1, full_name), email = COALESCE($2, email), phone = COALESCE($3, phone) WHERE id = $4`,
		body.FullName, body.Email, body.Phone, id)
	if err != nil {
		respondError(c, err)
		return
	}
	user, err := h.services.User.GetByID(c.Request.Context(), id.String())
	if err != nil {
		respondError(c, err)
		return
	}
	c.JSON(http.StatusOK, user)
}

func (h *AdminHandler) DeleteUser(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ID tidak valid"})
		return
	}
	if _, err := h.db.ExecContext(c.Request.Context(), `DELETE FROM users WHERE id = $1`, id); err != nil {
		respondError(c, err)
		return
	}
	c.Status(http.StatusNoContent)
}

func (h *AdminHandler) ListClasses(c *gin.Context) {
	var req domain.ListClassesRequest
	if err := c.ShouldBindQuery(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	res, err := h.services.Class.List(c.Request.Context(), req)
	if err != nil {
		respondError(c, err)
		return
	}
	c.JSON(http.StatusOK, res)
}

func (h *AdminHandler) CreateClass(c *gin.Context) {
	var req domain.CreateClassRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		// Allow missing school_id by resolving default
		var body struct {
			Name              string     `json:"name" binding:"required"`
			GradeLevel        *string    `json:"grade_level"`
			HomeroomTeacherID *uuid.UUID `json:"homeroom_teacher_id"`
			AcademicYear      string     `json:"academic_year"`
		}
		if err2 := c.ShouldBindJSON(&body); err2 != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
		req.Name = body.Name
		req.GradeLevel = body.GradeLevel
		req.HomeroomTeacherID = body.HomeroomTeacherID
		req.AcademicYear = body.AcademicYear
	}
	schoolID, err := h.resolveSchoolID(c.Request.Context(), req.SchoolID)
	if err != nil {
		respondError(c, err)
		return
	}
	req.SchoolID = schoolID
	cls, err := h.services.Class.Create(c.Request.Context(), req)
	if err != nil {
		respondError(c, err)
		return
	}
	c.JSON(http.StatusCreated, cls)
}

func (h *AdminHandler) UpdateClass(c *gin.Context) {
	var req domain.UpdateClassRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	cls, err := h.services.Class.Update(c.Request.Context(), c.Param("id"), req)
	if err != nil {
		respondError(c, err)
		return
	}
	c.JSON(http.StatusOK, cls)
}

func (h *AdminHandler) DeleteClass(c *gin.Context) {
	if err := h.services.Class.Delete(c.Request.Context(), c.Param("id")); err != nil {
		respondError(c, err)
		return
	}
	c.Status(http.StatusNoContent)
}

type adminAnnouncementRow struct {
	domain.Announcement
	Content    string `json:"content"`
	TargetRole string `json:"target_role"`
}

func (h *AdminHandler) ListAnnouncements(c *gin.Context) {
	var req domain.ListAnnouncementsRequest
	if err := c.ShouldBindQuery(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if req.Audience == "" {
		req.Audience = c.Query("target_role")
	}
	res, err := h.services.Announcement.List(c.Request.Context(), req)
	if err != nil {
		respondError(c, err)
		return
	}
	items := make([]adminAnnouncementRow, 0, len(res.Announcements))
	for _, a := range res.Announcements {
		items = append(items, adminAnnouncementRow{
			Announcement: a,
			Content:      a.Body,
			TargetRole:   a.Audience,
		})
	}
	c.JSON(http.StatusOK, gin.H{
		"announcements": items,
		"total":         res.Total,
		"page":          res.Page,
		"limit":         res.Limit,
	})
}

func (h *AdminHandler) CreateAnnouncement(c *gin.Context) {
	var body struct {
		SchoolID   uuid.UUID `json:"school_id"`
		Title      string    `json:"title" binding:"required"`
		Body       string    `json:"body"`
		Content    string    `json:"content"`
		Audience   string    `json:"audience"`
		TargetRole string    `json:"target_role"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	schoolID, err := h.resolveSchoolID(c.Request.Context(), body.SchoolID)
	if err != nil {
		respondError(c, err)
		return
	}
	msg := body.Body
	if msg == "" {
		msg = body.Content
	}
	aud := body.Audience
	if aud == "" {
		aud = body.TargetRole
	}
	ann, err := h.services.Announcement.Create(c.Request.Context(), domain.CreateAnnouncementRequest{
		SchoolID: schoolID,
		Title:    body.Title,
		Body:     msg,
		Audience: aud,
	})
	if err != nil {
		respondError(c, err)
		return
	}
	c.JSON(http.StatusCreated, ann)
}

func (h *AdminHandler) UpdateAnnouncement(c *gin.Context) {
	var body struct {
		Title      *string `json:"title"`
		Body       *string `json:"body"`
		Content    *string `json:"content"`
		Audience   *string `json:"audience"`
		TargetRole *string `json:"target_role"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	msg := body.Body
	if msg == nil {
		msg = body.Content
	}
	aud := body.Audience
	if aud == nil {
		aud = body.TargetRole
	}
	ann, err := h.services.Announcement.Update(c.Request.Context(), c.Param("id"), domain.UpdateAnnouncementRequest{
		Title:    body.Title,
		Body:     msg,
		Audience: aud,
	})
	if err != nil {
		respondError(c, err)
		return
	}
	c.JSON(http.StatusOK, ann)
}

func (h *AdminHandler) DeleteAnnouncement(c *gin.Context) {
	if err := h.services.Announcement.Delete(c.Request.Context(), c.Param("id")); err != nil {
		respondError(c, err)
		return
	}
	c.Status(http.StatusNoContent)
}

func (h *AdminHandler) ListSchools(c *gin.Context) {
	var req domain.ListSchoolsRequest
	if err := c.ShouldBindQuery(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	res, err := h.services.School.List(c.Request.Context(), req)
	if err != nil {
		respondError(c, err)
		return
	}
	c.JSON(http.StatusOK, res)
}

func (h *AdminHandler) ListAttendances(c *gin.Context) {
	var req domain.ListAttendancesRequest
	if err := c.ShouldBindQuery(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	res, err := h.services.Attendance.List(c.Request.Context(), req)
	if err != nil {
		respondError(c, err)
		return
	}
	c.JSON(http.StatusOK, res)
}

func (h *AdminHandler) FinanceSummary(c *gin.Context) {
	var req domain.ListInvoicesRequest
	if err := c.ShouldBindQuery(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	res, err := h.services.Invoice.List(c.Request.Context(), req)
	if err != nil {
		respondError(c, err)
		return
	}
	c.JSON(http.StatusOK, res)
}

func (h *AdminHandler) ListSubjects(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"data": []gin.H{
			{"id": "matematika", "name": "Matematika"},
			{"id": "bahasa-indonesia", "name": "Bahasa Indonesia"},
			{"id": "bahasa-inggris", "name": "Bahasa Inggris"},
			{"id": "ipa", "name": "IPA"},
			{"id": "ips", "name": "IPS"},
		},
		"total": 5,
		"page":  1,
		"limit": 10,
	})
}

func (h *AdminHandler) ListExams(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"exams": []gin.H{},
		"total": 0,
		"page":  1,
		"limit": 10,
	})
}
