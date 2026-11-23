package docs

import "github.com/swaggo/swag"

const docTemplate = `{"swagger":"2.0","info":{"title":"Aksara LMS API","version":"1.0.0"},"basePath":"/api/v1","paths":{}}`

var SwaggerInfo = &swag.Spec{InfoInstanceName: "swagger", SwaggerTemplate: docTemplate}

func init() { swag.Register(SwaggerInfo.InstanceName(), SwaggerInfo) }
