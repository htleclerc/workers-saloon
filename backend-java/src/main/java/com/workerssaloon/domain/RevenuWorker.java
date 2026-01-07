package com.workerssaloon.domain;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "revenu_workers")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RevenuWorker {
    @Id
    @ManyToOne
    @JoinColumn(name = "revenu_id", nullable = false)
    private RevenuQuotidien revenu;

    @Id
    @ManyToOne
    @JoinColumn(name = "worker_id", nullable = false)
    private Worker worker;

    @Column(name = "montant_brut", nullable = false, precision = 10, scale = 2)
    private BigDecimal montantBrut;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal salaire;
}


