package com.example.userservice.controller.dto;

import com.fasterxml.jackson.annotation.JsonAlias;

public class UpdateProfileRequest {
    private String name;
    private String email;
    private String phone;

    // Support both "address" and "defaultAddress" payloads without breaking clients.
    @JsonAlias({"defaultAddress"})
    private String address;

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }
}

