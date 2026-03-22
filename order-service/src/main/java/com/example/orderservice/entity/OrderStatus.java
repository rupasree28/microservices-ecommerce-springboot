package com.example.orderservice.entity;

public enum OrderStatus {
    PLACED,
    CONFIRMED,
    SHIPPED,
    OUT_FOR_DELIVERY,  // legacy; prefer ON_THE_WAY
    ON_THE_WAY,
    DELIVERED,
    CANCELLED
}

