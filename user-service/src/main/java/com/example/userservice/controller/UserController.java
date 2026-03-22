package com.example.userservice.controller;

import com.example.userservice.controller.dto.UpdateProfileRequest;
import com.example.userservice.controller.dto.MessageResponse;
import com.example.userservice.entity.UserProfile;
import com.example.userservice.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Collections;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public ResponseEntity<UserProfile> getMyProfile(Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).build();
        }
        String username = authentication.getName();
        UserProfile profile = userService.getProfile(username);
        if (profile == null) {
            // Auto-create a minimal profile for users registered via auth-service
            // who don't yet have a row in the user-service DB
            UserProfile newProfile = new UserProfile();
            newProfile.setUsername(username);
            profile = userService.createProfile(newProfile);
        }
        return ResponseEntity.ok(profile);
    }

    @PutMapping("/me")
    public ResponseEntity<UserProfile> updateMyProfile(Authentication authentication,
                                                       @RequestBody UpdateProfileRequest request) {
        if (authentication == null) {
            return ResponseEntity.status(401).build();
        }
        String username = authentication.getName();

        UserProfile updated = new UserProfile();
        updated.setName(request.getName());
        updated.setEmail(request.getEmail());
        updated.setPhone(request.getPhone());
        updated.setAddress(request.getAddress());

        return ResponseEntity.ok(userService.updateProfile(username, updated));
    }

    // Rebranding-safe addition: explicit update endpoint as /users/{userId}
    @PutMapping("/{userId}")
    public ResponseEntity<MessageResponse> updateUser(@PathVariable("userId") String userId,
                                                      @RequestBody UpdateProfileRequest request) {
        UserProfile updated = new UserProfile();
        updated.setName(request.getName());
        updated.setEmail(request.getEmail());
        updated.setPhone(request.getPhone());
        updated.setAddress(request.getAddress());

        userService.updateProfile(userId, updated);
        return ResponseEntity.ok(new MessageResponse("Profile updated successfully"));
    }

    @PostMapping
    public ResponseEntity<UserProfile> createProfile(@RequestBody UserProfile user) {
        return ResponseEntity.ok(userService.createProfile(user));
    }

    @GetMapping
    public ResponseEntity<List<UserProfile>> getAllUsers() {
        return ResponseEntity.ok(userService.getAllUsers());
    }

    @GetMapping("/{username}/addresses")
    public ResponseEntity<List<String>> getAddresses(@PathVariable("username") String username) {
        UserProfile profile = userService.getProfile(username);
        if (profile == null) {
            return ResponseEntity.notFound().build();
        }
        String addr = profile.getAddress();
        if (addr == null || addr.isBlank()) {
            return ResponseEntity.ok(Collections.emptyList());
        }
        return ResponseEntity.ok(Collections.singletonList(addr));
    }
}

