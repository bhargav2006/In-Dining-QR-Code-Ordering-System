package com.qr_restaurant.qr_restaurant_backend.controller;

import com.qr_restaurant.qr_restaurant_backend.dto.*;
import com.qr_restaurant.qr_restaurant_backend.model.enums.AvailabilityRequestStatus;
import com.qr_restaurant.qr_restaurant_backend.service.FoodAvailabilityService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/availability-requests")
@RequiredArgsConstructor
public class AdminAvailabilityController {

    private final FoodAvailabilityService foodAvailabilityService;

    // Get all requests or filter by status
    @GetMapping
    public ResponseEntity<List<AvailabilityRequestResponseDto>> getRequests(
            @RequestParam(required = false) AvailabilityRequestStatus status,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                foodAvailabilityService.getAdminRequests(authentication.getName(), status)
        );
    }

    // Approve availability request
    @PatchMapping("/{id}/approve")
    public ResponseEntity<AvailabilityRequestResponseDto> approveRequest(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) ReviewAvailabilityRequestDto review,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                foodAvailabilityService.reviewRequest(
                        id,
                        review,
                        authentication.getName(),
                        AvailabilityRequestStatus.APPROVED
                )
        );
    }

    // Reject availability request
    @PatchMapping("/{id}/reject")
    public ResponseEntity<AvailabilityRequestResponseDto> rejectRequest(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) ReviewAvailabilityRequestDto review,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                foodAvailabilityService.reviewRequest(
                        id,
                        review,
                        authentication.getName(),
                        AvailabilityRequestStatus.REJECTED
                )
        );
    }

}
