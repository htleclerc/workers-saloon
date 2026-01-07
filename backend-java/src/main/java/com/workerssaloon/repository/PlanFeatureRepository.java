package com.workerssaloon.repository;

import com.workerssaloon.domain.PlanFeature;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface PlanFeatureRepository extends JpaRepository<PlanFeature, UUID> {
    @Query("SELECT pf FROM PlanFeature pf JOIN pf.feature f WHERE pf.plan.id = :planId AND f.code = :featureCode")
    Optional<PlanFeature> findByPlanIdAndFeatureCode(@Param("planId") UUID planId, @Param("featureCode") String featureCode);
}


