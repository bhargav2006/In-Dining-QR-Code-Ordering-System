package com.qr_restaurant.qr_restaurant_backend.dto;

import com.qr_restaurant.qr_restaurant_backend.model.enums.OrderItemStatus;

import java.time.LocalDateTime;

public record KitchenOrderItemDto(

        Long id,

        Long orderId,

        String dishName,

        Integer quantity,

        OrderItemStatus status,

        Long assignedKitchenStaffId,

        String assignedKitchenStaffName,

        boolean assignedToMe,

        LocalDateTime cookingStartedAt,

        LocalDateTime readyAt

) {}