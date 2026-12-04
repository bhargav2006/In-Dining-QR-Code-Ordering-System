package com.qr_restaurant.qr_restaurant_backend.service;

import com.qr_restaurant.qr_restaurant_backend.dto.*;
import com.qr_restaurant.qr_restaurant_backend.model.*;
import com.qr_restaurant.qr_restaurant_backend.model.enums.AvailabilityRequestStatus;
import com.qr_restaurant.qr_restaurant_backend.model.enums.UserRole;

import com.qr_restaurant.qr_restaurant_backend.repository.DishRepository;
import com.qr_restaurant.qr_restaurant_backend.repository.UserRepository;
import com.qr_restaurant.qr_restaurant_backend.repository.FoodAvailabilityRequestRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class FoodAvailabilityService {

    private final FoodAvailabilityRequestRepository availabilityRequestRepository;
    private final DishRepository dishRepository;
    private final UserRepository userRepository;

    // 1. Get all dishes for kitchen staff
    @Transactional(readOnly = true)
    public List<KitchenDishDto> getKitchenDishes(String username) {

        User kitchenStaff = getAuthenticatedUser(username, UserRole.KITCHEN);

        return dishRepository.findKitchenDishes(kitchenStaff.getRestaurant().getId())
                .stream()
                .map(dish -> new KitchenDishDto(
                        dish.getId(),
                        dish.getName(),
                        Boolean.TRUE.equals(dish.getIsAvailable())
                ))
                .toList();
    }

    // 2. Submit a food availability request
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public AvailabilityRequestResponseDto createRequest(
            CreateAvailabilityRequestDto request,
            String username
    ) {

        User kitchenStaff = getAuthenticatedUser(username, UserRole.KITCHEN);
        Long restaurantId = kitchenStaff.getRestaurant().getId();

        // Lock the dish before checking pending requests
        Dish dish = getLockedDish(request.dishId(), restaurantId);

        // Reject duplicate pending requests
        boolean pendingRequestExists = availabilityRequestRepository
                .existsByDish_IdAndStatus(dish.getId(), AvailabilityRequestStatus.PENDING);

        if (pendingRequestExists) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A pending availability request already exists for this dish"
            );
        }

        // Reject unnecessary requests
        boolean currentAvailable = Boolean.TRUE.equals(dish.getIsAvailable());
        if (currentAvailable == request.requestedAvailability()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "The dish already has the requested availability"
            );
        }

        // Create a new request (do not change dish availability here)
        FoodAvailabilityRequest availabilityRequest = new FoodAvailabilityRequest();
        availabilityRequest.setRestaurant(kitchenStaff.getRestaurant());
        availabilityRequest.setDish(dish);
        availabilityRequest.setRequestedBy(kitchenStaff);
        availabilityRequest.setRequestedAvailability(request.requestedAvailability());
        availabilityRequest.setReason(request.reason().trim());
        availabilityRequest.setStatus(AvailabilityRequestStatus.PENDING);

        FoodAvailabilityRequest savedRequest = availabilityRequestRepository.save(availabilityRequest);

        return mapToDto(savedRequest);
    }

    // 3. Get kitchen staff's own requests
    @Transactional(readOnly = true)
    public List<AvailabilityRequestResponseDto> getMyRequests(String username) {

        User kitchenStaff = getAuthenticatedUser(username, UserRole.KITCHEN);

        return availabilityRequestRepository
                .findAllByRestaurant_IdAndRequestedBy_IdOrderByIdDesc(
                        kitchenStaff.getRestaurant().getId(),
                        kitchenStaff.getId()
                )
                .stream()
                .map(this::mapToDto)
                .toList();
    }

    // 4. Get all restaurant requests for admin
    @Transactional(readOnly = true)
    public List<AvailabilityRequestResponseDto> getAdminRequests(
            String username,
            AvailabilityRequestStatus status
    ) {

        User admin = getAuthenticatedUser(username, UserRole.ADMIN);
        Long restaurantId = admin.getRestaurant().getId();

        List<FoodAvailabilityRequest> requests = (status == null)
                ? availabilityRequestRepository.findAllByRestaurant_IdOrderByIdDesc(restaurantId)
                : availabilityRequestRepository.findAllByRestaurant_IdAndStatusOrderByIdDesc(restaurantId, status);

        return requests.stream()
                .map(this::mapToDto)
                .toList();
    }

    // 5. Approve or reject a request
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public AvailabilityRequestResponseDto reviewRequest(
            Long requestId,
            ReviewAvailabilityRequestDto review,
            String username,
            AvailabilityRequestStatus decision
    ) {

        User admin = getAuthenticatedUser(username, UserRole.ADMIN);

        if (decision != AvailabilityRequestStatus.APPROVED
                && decision != AvailabilityRequestStatus.REJECTED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid review decision"
            );
        }

        Long restaurantId = admin.getRestaurant().getId();

        // First identify the dish without loading the request
        Long dishId = availabilityRequestRepository
                .findDishIdForReview(requestId, restaurantId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Availability request not found"
                ));

        // Acquire the same dish lock used during submission
        Dish dish = getLockedDish(dishId, restaurantId);

        // Read the request after acquiring the lock
        FoodAvailabilityRequest availabilityRequest = availabilityRequestRepository
                .findByIdAndRestaurant_Id(requestId, restaurantId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Availability request not found"
                ));

        // Only pending requests can be reviewed
        if (availabilityRequest.getStatus() != AvailabilityRequestStatus.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This request has already been reviewed"
            );
        }

        // Update the request status
        availabilityRequest.setStatus(decision);
        availabilityRequest.setReviewedBy(admin);
        availabilityRequest.setReviewedAt(LocalDateTime.now());

        String remarks = (review == null) ? null : review.adminRemarks();
        availabilityRequest.setAdminRemarks(remarks == null ? null : remarks.trim());

        // Change food availability only when approved
        if (decision == AvailabilityRequestStatus.APPROVED) {
            dish.setIsAvailable(availabilityRequest.isRequestedAvailability());
            dishRepository.save(dish);
        }

        FoodAvailabilityRequest savedRequest = availabilityRequestRepository.save(availabilityRequest);

        return mapToDto(savedRequest);
    }

    // 6. Retrieve and lock a restaurant-specific dish
    private Dish getLockedDish(Long dishId, Long restaurantId) {
        return dishRepository
                .findDishForAvailabilityUpdate(dishId, restaurantId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Dish not found"
                ));
    }

    // 7. Verify authenticated user and role
    private User getAuthenticatedUser(String username, UserRole requiredRole) {
        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found"
                ));

        if (user.getRole() != requiredRole || user.getRestaurant() == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to perform this action"
            );
        }

        return user;
    }

    // 8. Convert entity into a response DTO
    private AvailabilityRequestResponseDto mapToDto(FoodAvailabilityRequest request) {
        User reviewer = request.getReviewedBy();

        return new AvailabilityRequestResponseDto(
                request.getId(),
                request.getDish().getId(),
                request.getDish().getName(),
                Boolean.TRUE.equals(request.getDish().getIsAvailable()),
                request.isRequestedAvailability(),
                request.getReason(),
                request.getStatus(),
                request.getRequestedBy().getId(),
                request.getRequestedBy().getFullName(),
                reviewer == null ? null : reviewer.getId(),
                reviewer == null ? null : reviewer.getFullName(),
                request.getAdminRemarks(),
                request.getRequestedAt(),
                request.getReviewedAt()
        );
    }

}
