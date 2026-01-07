package com.workerssaloon.repository;

import com.workerssaloon.domain.Worker;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface WorkerRepository extends JpaRepository<Worker, UUID> {
    List<Worker> findByTenantId(UUID tenantId);
    
    @Query("SELECT COUNT(w) FROM Worker w WHERE w.tenantId = :tenantId")
    Long countByTenantId(@Param("tenantId") UUID tenantId);
}


