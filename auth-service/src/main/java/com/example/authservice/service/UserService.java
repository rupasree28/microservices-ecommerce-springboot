package com.example.authservice.service;

import com.example.authservice.entity.User;

public interface UserService {

    User save(User user);

    User findByUsername(String username);
}

