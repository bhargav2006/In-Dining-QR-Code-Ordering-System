package com.qr_restaurant.qr_restaurant_backend.dto;

import com.qr_restaurant.qr_restaurant_backend.model.enums.UserRole;

public record StaffResponseDto(
        Long id,
        String username,
        String fullName,
        String email,
        String phoneNumber,
        UserRole role,
        Long restaurantId
) {}