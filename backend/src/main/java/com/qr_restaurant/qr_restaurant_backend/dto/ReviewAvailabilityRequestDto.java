package com.qr_restaurant.qr_restaurant_backend.dto;

import jakarta.validation.constraints.Size;

public record ReviewAvailabilityRequestDto(

        @Size(max = 500)
        String adminRemarks

) {}
