package com.example.userservice.service.impl;

import com.example.userservice.entity.UserProfile;
import com.example.userservice.repository.UserRepository;
import com.example.userservice.service.UserService;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;

    public UserServiceImpl(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserProfile getProfile(String username) {
        return userRepository.findByUsername(username).orElse(null);
    }

    @Override
    public UserProfile updateProfile(String username, UserProfile updated) {
        if (username == null || username.isBlank()) {
            throw new IllegalArgumentException("username is required");
        }

        Optional<UserProfile> existingOpt = userRepository.findByUsername(username);
        UserProfile existing;
        if (existingOpt.isPresent()) {
            existing = existingOpt.get();
        } else {
            // Create profile if missing to avoid 500s for new users.
            existing = new UserProfile();
            existing.setUsername(username);
        }
        existing.setName(updated.getName());
        existing.setEmail(updated.getEmail());
        existing.setPhone(updated.getPhone());
        existing.setAddress(updated.getAddress());
        return userRepository.save(existing);
    }

    @Override
    public List<UserProfile> getAllUsers() {
        return userRepository.findAll();
    }

    @Override
    public UserProfile createProfile(UserProfile user) {
        return userRepository.save(user);
    }
}

