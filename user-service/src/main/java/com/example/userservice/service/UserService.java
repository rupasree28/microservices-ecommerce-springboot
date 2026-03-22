package com.example.userservice.service;

import com.example.userservice.entity.UserProfile;

import java.util.List;

public interface UserService {
    UserProfile getProfile(String username);

    UserProfile updateProfile(String username, UserProfile updated);

    List<UserProfile> getAllUsers();

    UserProfile createProfile(UserProfile user);
}

