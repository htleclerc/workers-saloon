package com.workerssaloon.repository;

import com.workerssaloon.domain.TenantSubscription;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface TenantSubscriptionRepository extends JpaRepository<TenantSubscription, UUID> {
    @Query("SELECT ts FROM TenantSubscription ts WHERE ts.tenantId = :tenantId AND ts.status = 'active'")
    Optional<TenantSubscription> findActiveByTenantId(@Param("tenantId") UUID tenantId);
}


