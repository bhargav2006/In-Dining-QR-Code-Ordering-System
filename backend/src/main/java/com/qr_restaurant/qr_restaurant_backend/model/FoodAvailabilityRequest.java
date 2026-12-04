package com.qr_restaurant.qr_restaurant_backend.model;

import com.qr_restaurant.qr_restaurant_backend.model.enums.AvailabilityRequestStatus;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(
    name = "food_availability_requests",
    indexes = {
        @Index(
            name = "idx_availability_dish_status",
            columnList = "dish_id,status"
        ),
        @Index(
            name = "idx_availability_restaurant_status",
            columnList = "restaurant_id,status"
        )
    }
)
@Getter
@Setter
@NoArgsConstructor
public class FoodAvailabilityRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "restaurant_id", nullable = false)
    private Restaurant restaurant;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dish_id", nullable = false)
    private Dish dish;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "requested_by", nullable = false)
    private User requestedBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by")
    private User reviewedBy;

    @Column(nullable = false)
    private boolean requestedAvailability;

    @Column(nullable = false, length = 500)
    private String reason;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private AvailabilityRequestStatus status;

    @Column(length = 500)
    private String adminRemarks;

    @Column(nullable = false, updatable = false)
    private LocalDateTime requestedAt;

    private LocalDateTime reviewedAt;

    @PrePersist
    protected void onCreate() {

        if (requestedAt == null) {
            requestedAt = LocalDateTime.now();
        }

        if (status == null) {
            status = AvailabilityRequestStatus.PENDING;
        }
    }

}
