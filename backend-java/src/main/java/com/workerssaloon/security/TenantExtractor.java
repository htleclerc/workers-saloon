package com.workerssaloon.security;

import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
public class TenantExtractor {
    
    public String extractTenantId(Jwt jwt) {
        // Option 1: Tenant dans les claims du token
        String tenantId = jwt.getClaimAsString("tenant_id");
        if (tenantId != null && !tenantId.isEmpty()) {
            return tenantId;
        }
        
        // Option 2: Tenant dans les groupes
        List<String> groups = jwt.getClaimAsStringList("groups");
        if (groups != null) {
            return groups.stream()
                .filter(g -> g != null && g.startsWith("tenant:"))
                .map(g -> g.substring(7))
                .findFirst()
                .orElse(null);
        }
        
        // Option 3: Tenant depuis header HTTP (fallback)
        return null;
    }
    
    public String extractUserId(Jwt jwt) {
        return jwt.getSubject();
    }
    
    @SuppressWarnings("unchecked")
    public List<String> extractRoles(Jwt jwt) {
        Map<String, Object> realmAccess = jwt.getClaimAsMap("realm_access");
        if (realmAccess != null) {
            List<String> roles = (List<String>) realmAccess.get("roles");
            return roles != null ? roles : List.of();
        }
        return List.of();
    }
}

