package com.qr_restaurant.qr_restaurant_backend.dto;

import jakarta.validation.constraints.*;

public record CreateKitchenStaffDto(

    @NotBlank(message = "Username is required")
    @Size(min = 4, max = 50)
    @Pattern(regexp = "^[a-zA-Z0-9._-]+$")
    String username,

    @NotBlank(message = "Full name is required")
    @Size(max = 100)
    String fullName,

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email address")
    @Size(max = 180)
    String email,

    @Size(max = 20)
    String phoneNumber,

    @NotBlank(message = "Password is required")
    @Size(min = 6, max = 72)
    String password

) {}