package com.qr_restaurant.qr_restaurant_backend.dto;

import jakarta.validation.constraints.*;

public record CreateAvailabilityRequestDto(

        @NotNull(message = "Dish ID is required")
        @Positive
        Long dishId,

        @NotNull(message = "Requested availability is required")
        Boolean requestedAvailability,

        @NotBlank(message = "Reason is required")
        @Size(max = 500)
        String reason

) {}
