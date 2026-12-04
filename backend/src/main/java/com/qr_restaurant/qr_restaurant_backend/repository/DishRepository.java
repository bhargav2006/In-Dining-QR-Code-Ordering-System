package com.qr_restaurant.qr_restaurant_backend.repository;

import com.qr_restaurant.qr_restaurant_backend.model.Dish;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DishRepository extends JpaRepository<Dish, Long> {
    List<Dish> findByCategoryIdAndIsAvailableTrue(Long categoryId);
    List<Dish> findByRestaurantIdAndCategoryIdAndIsAvailableTrue(Long restaurantId, Long categoryId);

    List<Dish> findByIsAvailableTrue();
    List<Dish> findByRestaurantIdAndIsAvailableTrue(Long restaurantId);

    List<Dish> findByRestaurantId(Long restaurantId);

    List<Dish> findByNameContainingIgnoreCase(String name);
    List<Dish> findByRestaurantIdAndNameContainingIgnoreCase(Long restaurantId, String name);

    @Query("""
        SELECT d
        FROM Dish d
        WHERE d.restaurant.id = :restaurantId
        ORDER BY d.name ASC
        """)
    List<Dish> findKitchenDishes(
            @Param("restaurantId") Long restaurantId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT d
        FROM Dish d
        WHERE d.id = :dishId
          AND d.restaurant.id = :restaurantId
        """)
    Optional<Dish> findDishForAvailabilityUpdate(
            @Param("dishId") Long dishId,
            @Param("restaurantId") Long restaurantId
    );
}
