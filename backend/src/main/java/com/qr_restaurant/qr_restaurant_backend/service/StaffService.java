package com.qr_restaurant.qr_restaurant_backend.service;

import com.qr_restaurant.qr_restaurant_backend.dto.StaffResponseDto;
import com.qr_restaurant.qr_restaurant_backend.model.User;
import com.qr_restaurant.qr_restaurant_backend.dto.CreateKitchenStaffDto;
import com.qr_restaurant.qr_restaurant_backend.model.enums.UserRole;
import com.qr_restaurant.qr_restaurant_backend.repository.UserRepository;
import com.qr_restaurant.qr_restaurant_backend.security.SecurityUtil;
import com.qr_restaurant.qr_restaurant_backend.security.StaffPrincipal;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;

@Service
public class StaffService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public StaffService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public StaffResponseDto createKitchenStaff(CreateKitchenStaffDto request) {

        // 1. Get authenticated restaurant admin
        User admin = getAdmin();

        // 2. Normalize the email
        String email = request.email()
                .trim()
                .toLowerCase(Locale.ROOT);

        // 3. Check if email already exists
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email is already registered");
        }

        // 4. Check BCrypt password byte limit
        if (request.password()
                .getBytes(StandardCharsets.UTF_8).length > 72) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must not exceed 72 bytes");
        }

        // 5. Create kitchen staff account
        User kitchenStaff = new User();

        kitchenStaff.setFullName(request.fullName().trim());
        kitchenStaff.setEmail(email);

        // 6. Hash password
        kitchenStaff.setPassword(
                passwordEncoder.encode(request.password()));

        // 7. Assign role
        kitchenStaff.setRole(UserRole.KITCHEN);

        // 8. Assign admin's restaurant
        kitchenStaff.setRestaurant(admin.getRestaurant());
        // 9. username
        String username = request.username()
                .trim()
                .toLowerCase(Locale.ROOT);

        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Username already exists");
        }

        kitchenStaff.setUsername(username);
        kitchenStaff.setPhoneNumber(request.phoneNumber());

        // 10. Save kitchen staff
        User savedStaff;

        try {
            savedStaff = userRepository.saveAndFlush(kitchenStaff);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Staff account conflicts with existing data");
        }

        // 10. Return safe response
        return mapToResponse(savedStaff);
    }

    @Transactional(readOnly = true)
    public List<StaffResponseDto> getKitchenStaff() {

        User admin = getAdmin();

        return userRepository
                .findAllByRestaurantAndRoleOrderByIdAsc(
                        admin.getRestaurant(),
                        UserRole.KITCHEN)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    private User getAdmin() {

        StaffPrincipal principal = SecurityUtil.getCurrentStaff();

        User admin = userRepository
                .findByUsername(principal.getUsername())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found"));

        if (admin.getRole() != UserRole.ADMIN
                || admin.getRestaurant() == null) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only restaurant admins can manage staff");
        }

        return admin;
    }

    private StaffResponseDto mapToResponse(User user) {

        return new StaffResponseDto(
                user.getId(),
                user.getUsername(),
                user.getFullName(),
                user.getEmail(),
                user.getPhoneNumber(),
                user.getRole(),
                user.getRestaurant().getId());
    }
}