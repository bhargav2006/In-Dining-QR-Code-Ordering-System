package com.qr_restaurant.qr_restaurant_backend.dto;

import com.qr_restaurant.qr_restaurant_backend.model.enums.AvailabilityRequestStatus;

import java.time.LocalDateTime;

public record AvailabilityRequestResponseDto(

        Long id,

        Long dishId,

        String dishName,

        boolean currentAvailability,

        boolean requestedAvailability,

        String reason,

        AvailabilityRequestStatus status,

        Long requestedById,

        String requestedByName,

        Long reviewedById,

        String reviewedByName,

        String adminRemarks,

        LocalDateTime requestedAt,

        LocalDateTime reviewedAt

) {}
