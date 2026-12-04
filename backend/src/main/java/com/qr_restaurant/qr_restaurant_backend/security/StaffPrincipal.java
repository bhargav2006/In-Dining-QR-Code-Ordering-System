package com.qr_restaurant.qr_restaurant_backend.security;

import com.qr_restaurant.qr_restaurant_backend.model.enums.UserRole;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.security.Principal;

/**
 * Verified security principal stored in the Spring SecurityContextHolder.
 * Encapsulates the authenticated staff member's identity, role, and restaurant tenancy.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StaffPrincipal implements Serializable, Principal {

    private Long userId;
    private String username;
    private UserRole role;
    private Long restaurantId;

    @Override
    public String getName() {
        return username;
    }
}
