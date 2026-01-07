package com.workerssaloon.domain;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Entity
@Table(name = "plan_features")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class PlanFeature {
    @Id
    @ManyToOne
    @JoinColumn(name = "plan_id", nullable = false)
    private SubscriptionPlan plan;

    @Id
    @ManyToOne
    @JoinColumn(name = "feature_id", nullable = false)
    private Feature feature;

    @Column(name = "is_enabled")
    private Boolean isEnabled = true;

    @Column(name = "limit_value")
    private Integer limitValue;

    @Column(name = "limit_period", length = 20)
    private String limitPeriod;

    @Column(columnDefinition = "jsonb")
    private String metadata;
}


