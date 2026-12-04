package com.qr_restaurant.qr_restaurant_backend.controller;

import com.qr_restaurant.qr_restaurant_backend.dto.KitchenOrderItemDto;
import com.qr_restaurant.qr_restaurant_backend.model.enums.OrderItemStatus;
import com.qr_restaurant.qr_restaurant_backend.service.KitchenPreparationService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/kitchen/preparation")
@RequiredArgsConstructor
public class KitchenPreparationController {

    private final KitchenPreparationService
            kitchenPreparationService;


    // Get all kitchen items or filter by status

    @GetMapping("/items")
    public ResponseEntity<List<KitchenOrderItemDto>>
            getKitchenItems(

            @RequestParam(required = false)
            OrderItemStatus status,

            Authentication authentication
    ) {

        return ResponseEntity.ok(
                kitchenPreparationService.getKitchenItems(
                        authentication.getName(),
                        status
                )
        );
    }


    // Start cooking an order item

    @PatchMapping("/items/{id}/start-cooking")
    public ResponseEntity<KitchenOrderItemDto>
            startCooking(

            @PathVariable("id") Long itemId,

            Authentication authentication
    ) {

        return ResponseEntity.ok(
                kitchenPreparationService.startCooking(
                        itemId,
                        authentication.getName()
                )
        );
    }


    // Mark order item ready for delivery

    @PatchMapping("/items/{id}/mark-ready")
    public ResponseEntity<KitchenOrderItemDto>
            markReady(

            @PathVariable("id") Long itemId,

            Authentication authentication
    ) {

        return ResponseEntity.ok(
                kitchenPreparationService.markReady(
                        itemId,
                        authentication.getName()
                )
        );
    }

}