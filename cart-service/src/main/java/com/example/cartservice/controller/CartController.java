package com.example.cartservice.controller;

import com.example.cartservice.controller.dto.AddToCartRequest;
import com.example.cartservice.entity.CartItem;
import com.example.cartservice.service.CartService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    public ResponseEntity<List<CartItem>> getCart(Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).build();
        }
        List<CartItem> items = cartService.getCart(parseUserId(authentication));
        return ResponseEntity.ok(items);
    }

    @PostMapping("/add")
    public ResponseEntity<CartItem> addToCart(@Valid @RequestBody AddToCartRequest request,
                                              Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).build();
        }
        CartItem item = cartService.addToCart(parseUserId(authentication),
                request.getProductId(), request.getQuantity());
        return ResponseEntity.ok(item);
    }

    @GetMapping("/my")
    public ResponseEntity<List<CartItem>> getMyCart(Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).build();
        }
        List<CartItem> items = cartService.getCart(parseUserId(authentication));
        return ResponseEntity.ok(items);
    }

    /**
     * Clear cart (authenticated user).
     * Must be declared before /{userId} to avoid path conflict.
     */
    @DeleteMapping("/clear")
    public ResponseEntity<Void> clearCartAuth(Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).build();
        }
        Long userId = parseUserId(authentication);
        cartService.clearCart(userId);
        return ResponseEntity.noContent().build();
    }

    /**
     * Remove single item (authenticated user).
     */
    @DeleteMapping("/remove/{productId}")
    public ResponseEntity<Void> removeFromCart(@PathVariable("productId") Long productId,
                                               Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).build();
        }
        Long userId = parseUserId(authentication);
        cartService.removeItem(userId, productId);
        return ResponseEntity.noContent().build();
    }

    /**
     * Remove single item by userId and productId.
     * DELETE /api/cart/{userId}/items/{productId}
     */
    @DeleteMapping("/{userId}/items/{productId}")
    public ResponseEntity<?> removeItem(
            @PathVariable Long userId,
            @PathVariable Long productId) {
        cartService.removeItem(userId, productId);
        return ResponseEntity.noContent().build();
    }

    /**
     * Clear entire cart by userId.
     * DELETE /api/cart/{userId}
     */
    @DeleteMapping("/{userId}")
    public ResponseEntity<Void> clearCart(@PathVariable Long userId) {
        cartService.clearCart(userId);
        return ResponseEntity.noContent().build();
    }

    private Long parseUserId(Authentication authentication) {
        try {
            return Long.parseLong(authentication.getName());
        } catch (NumberFormatException e) {
            // Use a stable, positive long derived from the username
            // so that each user always maps to their own cart
            return (long) Math.abs(authentication.getName().hashCode());
        }
    }
}

