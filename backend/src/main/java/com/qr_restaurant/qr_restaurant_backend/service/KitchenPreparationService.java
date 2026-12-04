package com.qr_restaurant.qr_restaurant_backend.service;

import com.qr_restaurant.qr_restaurant_backend.dto.KitchenOrderItemDto;
import com.qr_restaurant.qr_restaurant_backend.model.OrderItem;
import com.qr_restaurant.qr_restaurant_backend.model.User;
import com.qr_restaurant.qr_restaurant_backend.model.enums.OrderItemStatus;
import com.qr_restaurant.qr_restaurant_backend.model.enums.OrderStatus;
import com.qr_restaurant.qr_restaurant_backend.model.enums.UserRole;
import com.qr_restaurant.qr_restaurant_backend.repository.OrderItemRepository;
import com.qr_restaurant.qr_restaurant_backend.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class KitchenPreparationService {

    private final OrderItemRepository orderItemRepository;
    private final UserRepository userRepository;
    private final Set<OrderStatus> activeOrderStatuses;

    public KitchenPreparationService(
            OrderItemRepository orderItemRepository,
            UserRepository userRepository,

            @Value("${app.kitchen.active-order-statuses}")
            String configuredStatuses
    ) {

        this.orderItemRepository = orderItemRepository;
        this.userRepository = userRepository;

        this.activeOrderStatuses =
                Arrays.stream(configuredStatuses.split(","))
                        .map(String::trim)
                        .map(OrderStatus::valueOf)
                        .collect(Collectors.toUnmodifiableSet());
    }


    // 1. Get incoming and active kitchen items

    @Transactional(readOnly = true)
    public List<KitchenOrderItemDto> getKitchenItems(
            String username,
            OrderItemStatus status
    ) {

        User kitchenStaff = getKitchenStaff(username);

        Set<OrderItemStatus> statuses =
                status == null
                        ? EnumSet.allOf(OrderItemStatus.class)
                        : EnumSet.of(status);

        return orderItemRepository.findKitchenItems(
                        kitchenStaff.getRestaurant().getId(),
                        statuses,
                        activeOrderStatuses
                )
                .stream()
                .map(item -> mapToDto(item, kitchenStaff))
                .toList();
    }


    // 2. Start cooking and claim an order item

    @Transactional
    public KitchenOrderItemDto startCooking(
            Long itemId,
            String username
    ) {

        User kitchenStaff = getKitchenStaff(username);

        OrderItem item = getLockedItem(
                itemId,
                kitchenStaff
        );

        validateActiveOrder(item);

        // Only PLACED items can be claimed
        if (item.getPreparationStatus()
                != OrderItemStatus.PLACED
                || item.getAssignedKitchenStaff() != null) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Food item has already been claimed "
                            + "or is not available for cooking"
            );
        }

        // Assign authenticated kitchen staff
        item.setAssignedKitchenStaff(kitchenStaff);

        item.setPreparationStatus(
                OrderItemStatus.COOKING
        );

        item.setCookingStartedAt(
                LocalDateTime.now()
        );

        OrderItem savedItem =
                orderItemRepository.save(item);

        return mapToDto(savedItem, kitchenStaff);
    }


    // 3. Mark the food item ready for delivery

    @Transactional
    public KitchenOrderItemDto markReady(
            Long itemId,
            String username
    ) {

        User kitchenStaff = getKitchenStaff(username);

        OrderItem item = getLockedItem(
                itemId,
                kitchenStaff
        );

        validateActiveOrder(item);

        // Only COOKING items can become ready
        if (item.getPreparationStatus()
                != OrderItemStatus.COOKING) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only cooking items can be marked ready"
            );
        }

        // Verify the item is assigned to this staff member
        if (item.getAssignedKitchenStaff() == null
                || !Objects.equals(
                    item.getAssignedKitchenStaff().getId(),
                    kitchenStaff.getId()
                )) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This food item is assigned "
                            + "to another kitchen staff member"
            );
        }

        item.setPreparationStatus(
                OrderItemStatus.READY_FOR_DELIVERY
        );

        item.setReadyAt(LocalDateTime.now());

        OrderItem savedItem =
                orderItemRepository.save(item);

        return mapToDto(savedItem, kitchenStaff);
    }


    // 4. Retrieve and lock restaurant-specific order item

    private OrderItem getLockedItem(
            Long itemId,
            User kitchenStaff
    ) {

        return orderItemRepository.findByIdForUpdate(
                        itemId,
                        kitchenStaff.getRestaurant().getId()
                )
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Order item not found"
                        )
                );
    }


    // 5. Ensure parent order is still eligible

    private void validateActiveOrder(OrderItem item) {

        if (!activeOrderStatuses.contains(
                item.getOrder().getStatus()
        )) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This order is no longer eligible "
                            + "for kitchen preparation"
            );
        }
    }


    // 6. Retrieve authenticated kitchen staff

    private User getKitchenStaff(String username) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.UNAUTHORIZED,
                                "Authenticated user not found"
                        )
                );

        if (user.getRole() != UserRole.KITCHEN
                || user.getRestaurant() == null) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only kitchen staff can manage preparation"
            );
        }

        return user;
    }


    // 7. Convert OrderItem entity into safe DTO

    private KitchenOrderItemDto mapToDto(
            OrderItem item,
            User currentStaff
    ) {

        User assignedStaff =
                item.getAssignedKitchenStaff();

        return new KitchenOrderItemDto(

                item.getId(),

                item.getOrder().getId(),

                item.getDish().getName(),

                item.getQuantity(),

                item.getPreparationStatus(),

                assignedStaff == null
                        ? null
                        : assignedStaff.getId(),

                assignedStaff == null
                        ? null
                        : assignedStaff.getFullName(),

                assignedStaff != null
                        && Objects.equals(
                            assignedStaff.getId(),
                            currentStaff.getId()
                        ),

                item.getCookingStartedAt(),

                item.getReadyAt()
        );
    }

}