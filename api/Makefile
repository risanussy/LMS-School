.PHONY: all build run api migrate test clean docker-up docker-down docker-build swagger swag deps

APP_NAME=lms-school-api
DOCKER_COMPOSE=docker compose

all: build

build:
	go build -o bin/api cmd/api/main.go

swagger:
	swag init -g cmd/api/main.go -o cmd/api/docs

swag: swagger

api:
	go run cmd/api/main.go

migrate:
	go run cmd/api/main.go migrate

test:
	go test -v ./...

clean:
	rm -rf bin/

docker-up:
	$(DOCKER_COMPOSE) up -d

docker-build:
	$(DOCKER_COMPOSE) up -d --build

docker-down:
	$(DOCKER_COMPOSE) down -v

docker-logs:
	$(DOCKER_COMPOSE) logs -f

dev-setup: docker-up
	sleep 5
	go mod download
	go run cmd/api/main.go migrate

deps:
	go mod download
	go mod tidy
