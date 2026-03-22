package com.example.cartservice.service;

import com.example.cartservice.entity.CartItem;

import java.util.List;

public interface CartService {

    CartItem addToCart(Long userId, Long productId, int quantity);

    List<CartItem> getCart(Long userId);

    void removeFromCart(Long userId, Long productId);

    void removeItem(Long userId, Long productId);

    void clearCart(Long userId);
}

