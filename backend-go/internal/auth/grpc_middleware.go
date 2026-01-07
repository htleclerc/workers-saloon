package auth

import (
	"context"
	"strings"

	"google.golang.org/grpc"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/metadata"
	"google.golang.org/grpc/status"
)

const (
	TenantIDKey = "tenant_id"
	UserIDKey   = "user_id"
)

func AuthInterceptor(validator *KeycloakValidator) grpc.UnaryServerInterceptor {
	return func(
		ctx context.Context,
		req interface{},
		info *grpc.UnaryServerInfo,
		handler grpc.UnaryHandler,
	) (interface{}, error) {
		md, ok := metadata.FromIncomingContext(ctx)
		if !ok {
			return nil, status.Errorf(codes.Unauthenticated, "metadata not found")
		}

		authHeaders := md.Get("authorization")
		if len(authHeaders) == 0 {
			return nil, status.Errorf(codes.Unauthenticated, "authorization header not found")
		}

		tokenString := strings.TrimPrefix(authHeaders[0], "Bearer ")
		token, err := validator.ValidateToken(tokenString)
		if err != nil {
			return nil, status.Errorf(codes.Unauthenticated, "invalid token: %v", err)
		}

		// Extraire tenant ID et l'ajouter au contexte
		tenantID := validator.ExtractTenantID(token)
		if tenantID != "" {
			ctx = context.WithValue(ctx, TenantIDKey, tenantID)
		}

		// Extraire user ID
		userID := validator.ExtractUserID(token)
		if userID != "" {
			ctx = context.WithValue(ctx, UserIDKey, userID)
		}

		return handler(ctx, req)
	}
}


