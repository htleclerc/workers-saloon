package auth

import (
	"context"
	"crypto/rsa"
	"sync"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/lestrrat-go/jwx/jwk"
)

type KeycloakValidator struct {
	issuerURL string
	jwksURL   string
	jwkSet    jwk.Set
	mu        sync.RWMutex
	lastFetch time.Time
	cacheTTL  time.Duration
}

func NewKeycloakValidator(issuerURL string) (*KeycloakValidator, error) {
	kv := &KeycloakValidator{
		issuerURL: issuerURL,
		jwksURL:   issuerURL + "/protocol/openid-connect/certs",
		cacheTTL:  10 * time.Minute,
	}

	if err := kv.refreshJWKS(); err != nil {
		return nil, err
	}

	return kv, nil
}

func (kv *KeycloakValidator) refreshJWKS() error {
	kv.mu.Lock()
	defer kv.mu.Unlock()

	// Vérifier si le cache est encore valide
	if time.Since(kv.lastFetch) < kv.cacheTTL && kv.jwkSet != nil {
		return nil
	}

	set, err := jwk.Fetch(context.Background(), kv.jwksURL)
	if err != nil {
		return err
	}

	kv.jwkSet = set
	kv.lastFetch = time.Now()
	return nil
}

func (kv *KeycloakValidator) ValidateToken(tokenString string) (*jwt.Token, error) {
	// Rafraîchir JWKS si nécessaire
	if err := kv.refreshJWKS(); err != nil {
		return nil, err
	}

	kv.mu.RLock()
	jwkSet := kv.jwkSet
	kv.mu.RUnlock()

	token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodRSA); !ok {
			return nil, jwt.ErrSignatureInvalid
		}

		kid, ok := token.Header["kid"].(string)
		if !ok {
			return nil, jwt.ErrInvalidKey
		}

		key, found := jwkSet.LookupKeyID(kid)
		if !found {
			return nil, jwt.ErrInvalidKey
		}

		var pubkey rsa.PublicKey
		if err := key.Raw(&pubkey); err != nil {
			return nil, err
		}

		return &pubkey, nil
	})

	if err != nil {
		return nil, err
	}

	if !token.Valid {
		return nil, jwt.ErrInvalidKey
	}

	// Vérifier l'issuer
	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		return nil, jwt.ErrInvalidKey
	}

	if iss, ok := claims["iss"].(string); !ok || iss != kv.issuerURL {
		return nil, jwt.ErrInvalidKey
	}

	// Vérifier l'expiration
	if exp, ok := claims["exp"].(float64); ok {
		if time.Now().Unix() > int64(exp) {
			return nil, jwt.ErrTokenExpired
		}
	}

	return token, nil
}

func (kv *KeycloakValidator) ExtractTenantID(token *jwt.Token) string {
	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		return ""
	}

	// Option 1: Tenant dans les claims
	if tenantID, ok := claims["tenant_id"].(string); ok && tenantID != "" {
		return tenantID
	}

	// Option 2: Tenant dans les groupes
	if groups, ok := claims["groups"].([]interface{}); ok {
		for _, g := range groups {
			if group, ok := g.(string); ok && len(group) > 7 && group[:7] == "tenant:" {
				return group[7:]
			}
		}
	}

	return ""
}

func (kv *KeycloakValidator) ExtractRoles(token *jwt.Token) []string {
	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		return []string{}
	}

	if realmAccess, ok := claims["realm_access"].(map[string]interface{}); ok {
		if roles, ok := realmAccess["roles"].([]interface{}); ok {
			result := make([]string, 0, len(roles))
			for _, r := range roles {
				if role, ok := r.(string); ok {
					result = append(result, role)
				}
			}
			return result
		}
	}
	return []string{}
}

func (kv *KeycloakValidator) ExtractUserID(token *jwt.Token) string {
	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		return ""
	}

	if sub, ok := claims["sub"].(string); ok {
		return sub
	}

	return ""
}


