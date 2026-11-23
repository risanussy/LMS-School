package service

import (
	"fmt"

	"github.com/risanussy/lms-school/api/internal/domain"

	"github.com/google/uuid"
)

// parseUUID mem-parse string UUID; error dibungkus sebagai ErrInvalidInput
func parseUUID(value, field string) (uuid.UUID, error) {
	id, err := uuid.Parse(value)
	if err != nil {
		return uuid.Nil, fmt.Errorf("%s tidak valid: %w", field, domain.ErrInvalidInput)
	}
	return id, nil
}

// validateOptionalUUID memvalidasi filter UUID opsional (string kosong dianggap valid)
func validateOptionalUUID(value, field string) error {
	if value == "" {
		return nil
	}
	_, err := parseUUID(value, field)
	return err
}
