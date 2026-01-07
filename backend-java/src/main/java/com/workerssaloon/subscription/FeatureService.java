package com.workerssaloon.subscription;

import com.workerssaloon.domain.*;
import com.workerssaloon.repository.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.Optional;
import java.util.UUID;

@Service
@Slf4j
public class FeatureService {
    
    @Autowired
    private TenantSubscriptionRepository subscriptionRepository;
    
    @Autowired
    private PlanFeatureRepository planFeatureRepository;
    
    @Autowired
    private RedisTemplate<String, Object> redisTemplate;
    
    @Autowired
    private WorkerRepository workerRepository;
    
    @Autowired
    private ClientRepository clientRepository;
    
    private static final String CACHE_KEY_PREFIX = "feature:";
    private static final Duration CACHE_TTL = Duration.ofHours(24);
    
    @Cacheable(value = "features", key = "#tenantId + ':' + #featureCode.code")
    public boolean isFeatureEnabled(String tenantId, FeatureCode featureCode) {
        TenantSubscription subscription = getActiveSubscription(tenantId);
        
        return planFeatureRepository
            .findByPlanIdAndFeatureCode(subscription.getPlanId(), featureCode.getCode())
            .map(PlanFeature::getIsEnabled)
            .orElse(false);
    }
    
    public boolean checkLimit(String tenantId, FeatureCode featureCode, int currentValue) {
        TenantSubscription subscription = getActiveSubscription(tenantId);
        
        Optional<PlanFeature> planFeature = planFeatureRepository
            .findByPlanIdAndFeatureCode(subscription.getPlanId(), featureCode.getCode());
        
        if (planFeature.isEmpty() || !planFeature.get().getIsEnabled()) {
            return false;
        }
        
        Integer limit = planFeature.get().getLimitValue();
        if (limit == null) {
            return true; // Pas de limite
        }
        
        // Vérifier le compteur en cache
        String counterKey = CACHE_KEY_PREFIX + tenantId + ":" + featureCode.getCode() + ":count";
        Integer cachedCount = (Integer) redisTemplate.opsForValue().get(counterKey);
        
        if (cachedCount != null) {
            return cachedCount < limit;
        }
        
        // Calculer depuis DB et mettre en cache
        int actualCount = getCurrentCount(tenantId, featureCode);
        redisTemplate.opsForValue().set(counterKey, actualCount, CACHE_TTL);
        
        return actualCount < limit;
    }
    
    @CacheEvict(value = "features", allEntries = true)
    public void invalidateFeatureCache() {
        log.info("Feature cache invalidated");
    }
    
    private TenantSubscription getActiveSubscription(String tenantId) {
        return subscriptionRepository
            .findActiveByTenantId(java.util.UUID.fromString(tenantId))
            .orElseThrow(() -> new SubscriptionNotFoundException(
                "No active subscription found for tenant: " + tenantId));
    }
    
    private int getCurrentCount(String tenantId, FeatureCode featureCode) {
        UUID tenantUUID = java.util.UUID.fromString(tenantId);
        // Implémentation selon le type de feature
        switch (featureCode) {
            case MAX_WORKERS:
                return workerRepository.countByTenantId(tenantUUID).intValue();
            case MAX_CLIENTS:
                return clientRepository.countByTenantId(tenantUUID).intValue();
            default:
                return 0;
        }
    }
}


