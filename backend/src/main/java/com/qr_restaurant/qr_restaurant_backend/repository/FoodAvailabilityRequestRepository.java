package com.qr_restaurant.qr_restaurant_backend.repository;

import com.qr_restaurant.qr_restaurant_backend.model.FoodAvailabilityRequest;
import com.qr_restaurant.qr_restaurant_backend.model.enums.AvailabilityRequestStatus;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FoodAvailabilityRequestRepository
        extends JpaRepository<FoodAvailabilityRequest, Long> {

    // Check for duplicate pending requests
    boolean existsByDish_IdAndStatus(
            Long dishId,
            AvailabilityRequestStatus status
    );

    // Get kitchen staff's own requests
    List<FoodAvailabilityRequest>
        findAllByRestaurant_IdAndRequestedBy_IdOrderByIdDesc(
                Long restaurantId,
                Long requestedById
        );

    // Get all restaurant requests
    List<FoodAvailabilityRequest>
        findAllByRestaurant_IdOrderByIdDesc(
                Long restaurantId
        );

    // Filter restaurant requests by status
    List<FoodAvailabilityRequest>
        findAllByRestaurant_IdAndStatusOrderByIdDesc(
                Long restaurantId,
                AvailabilityRequestStatus status
        );

    // Find a restaurant-specific request
    Optional<FoodAvailabilityRequest>
        findByIdAndRestaurant_Id(
                Long id,
                Long restaurantId
        );

    // Identify which dish must be locked during review
    @Query("""
        SELECT r.dish.id
        FROM FoodAvailabilityRequest r
        WHERE r.id = :requestId
          AND r.restaurant.id = :restaurantId
        """)
    Optional<Long> findDishIdForReview(
            @Param("requestId") Long requestId,
            @Param("restaurantId") Long restaurantId
    );

}
