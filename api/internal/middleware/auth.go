package middleware

import (
	"net/http"
	"strings"

	"github.com/golang-jwt/jwt/v5"

	"github.com/gin-gonic/gin"
)

// Kunci context yang diisi oleh AuthRequired
const (
	ContextUserID   = "user_id"
	ContextRole     = "role"
	ContextEmail    = "email"
	ContextSchoolID = "school_id"
)

// AuthRequired memvalidasi header "Authorization: Bearer <jwt>" (HS256).
// Jika valid, claims disimpan di gin.Context (user_id, role, email, school_id).
func AuthRequired(secret string) gin.HandlerFunc {
	key := []byte(secret)

	return func(c *gin.Context) {
		header := c.GetHeader("Authorization")
		parts := strings.SplitN(header, " ", 2)
		if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") || strings.TrimSpace(parts[1]) == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "token tidak ditemukan"})
			return
		}

		claims := jwt.MapClaims{}
		token, err := jwt.ParseWithClaims(strings.TrimSpace(parts[1]), claims,
			func(t *jwt.Token) (interface{}, error) { return key, nil },
			jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}),
		)
		if err != nil || !token.Valid {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "token tidak valid atau kedaluwarsa"})
			return
		}

		sub, _ := claims["sub"].(string)
		if sub == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "token tidak valid"})
			return
		}

		role, _ := claims["role"].(string)
		email, _ := claims["email"].(string)
		schoolID, _ := claims["school_id"].(string)

		c.Set(ContextUserID, sub)
		c.Set(ContextRole, role)
		c.Set(ContextEmail, email)
		c.Set(ContextSchoolID, schoolID)

		c.Next()
	}
}

// RequireRoles membatasi akses hanya untuk role tertentu (dipakai setelah AuthRequired)
func RequireRoles(roles ...string) gin.HandlerFunc {
	allowed := make(map[string]struct{}, len(roles))
	for _, r := range roles {
		allowed[r] = struct{}{}
	}

	return func(c *gin.Context) {
		role := c.GetString(ContextRole)
		if _, ok := allowed[role]; !ok {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "akses ditolak"})
			return
		}
		c.Next()
	}
}
