package com.workerssaloon.repository;

import com.workerssaloon.domain.Client;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ClientRepository extends JpaRepository<Client, UUID> {
    List<Client> findByTenantId(UUID tenantId);
    
    @Query("SELECT COUNT(c) FROM Client c WHERE c.tenantId = :tenantId")
    Long countByTenantId(@Param("tenantId") UUID tenantId);
}


