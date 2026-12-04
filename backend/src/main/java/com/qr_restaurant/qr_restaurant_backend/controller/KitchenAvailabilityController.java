package com.qr_restaurant.qr_restaurant_backend.controller;

import com.qr_restaurant.qr_restaurant_backend.dto.*;
import com.qr_restaurant.qr_restaurant_backend.service.FoodAvailabilityService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/kitchen/availability-requests")
@RequiredArgsConstructor
public class KitchenAvailabilityController {

    private final FoodAvailabilityService foodAvailabilityService;

    // Get restaurant dishes
    @GetMapping("/dishes")
    public ResponseEntity<List<KitchenDishDto>> getKitchenDishes(Authentication authentication) {
        return ResponseEntity.ok(
                foodAvailabilityService.getKitchenDishes(authentication.getName())
        );
    }

    // Submit availability request
    @PostMapping
    public ResponseEntity<AvailabilityRequestResponseDto> createRequest(
            @Valid @RequestBody CreateAvailabilityRequestDto request,
            Authentication authentication
    ) {
        AvailabilityRequestResponseDto response = foodAvailabilityService.createRequest(
                request,
                authentication.getName()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Get kitchen staff's own requests
    @GetMapping
    public ResponseEntity<List<AvailabilityRequestResponseDto>> getMyRequests(Authentication authentication) {
        return ResponseEntity.ok(
                foodAvailabilityService.getMyRequests(authentication.getName())
        );
    }

}
