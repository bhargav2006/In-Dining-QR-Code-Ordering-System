package com.qr_restaurant.qr_restaurant_backend.controller;

import com.qr_restaurant.qr_restaurant_backend.dto.CreateKitchenStaffDto;
import com.qr_restaurant.qr_restaurant_backend.dto.StaffResponseDto;

import com.qr_restaurant.qr_restaurant_backend.service.StaffService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/staff/kitchen")
public class KitchenStaffController {

    private final StaffService staffService;

    public KitchenStaffController(StaffService staffService) {
        this.staffService = staffService;
    }

    @PostMapping
    public ResponseEntity<StaffResponseDto> createKitchenStaff(
            @Valid @RequestBody CreateKitchenStaffDto request
    ) {

        StaffResponseDto response = staffService.createKitchenStaff(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @GetMapping
    public ResponseEntity<List<StaffResponseDto>> getKitchenStaff() {

        return ResponseEntity.ok(staffService.getKitchenStaff());
    }
}