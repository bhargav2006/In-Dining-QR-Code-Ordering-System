package com.qr_restaurant.qr_restaurant_backend.repository;

import com.qr_restaurant.qr_restaurant_backend.model.OrderItem;
import com.qr_restaurant.qr_restaurant_backend.model.enums.OrderItemStatus;
import com.qr_restaurant.qr_restaurant_backend.model.enums.OrderStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface OrderItemRepository
        extends JpaRepository<OrderItem, Long> {

    // Get kitchen items for the authenticated staff's restaurant
    @Query("""
        SELECT i
        FROM OrderItem i
        WHERE i.order.restaurant.id = :restaurantId
          AND i.preparationStatus IN :itemStatuses
          AND i.order.status IN :orderStatuses
        ORDER BY i.order.id ASC, i.id ASC
        """)
    List<OrderItem> findKitchenItems(

            @Param("restaurantId")
            Long restaurantId,

            @Param("itemStatuses")
            Collection<OrderItemStatus> itemStatuses,

            @Param("orderStatuses")
            Collection<OrderStatus> orderStatuses
    );


    // Lock an order item before changing its preparation status
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT i
        FROM OrderItem i
        WHERE i.id = :itemId
          AND i.order.restaurant.id = :restaurantId
        """)
    Optional<OrderItem> findByIdForUpdate(

            @Param("itemId")
            Long itemId,

            @Param("restaurantId")
            Long restaurantId
    );

}