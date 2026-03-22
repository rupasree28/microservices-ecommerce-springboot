package com.example.cartservice.service.impl;

import com.example.cartservice.entity.Cart;
import com.example.cartservice.entity.CartItem;
import com.example.cartservice.repository.CartRepository;
import com.example.cartservice.service.CartService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@Transactional
public class CartServiceImpl implements CartService {

    private final CartRepository cartRepository;
    private final RestTemplate restTemplate;

    public CartServiceImpl(CartRepository cartRepository, RestTemplate restTemplate) {
        this.cartRepository = cartRepository;
        this.restTemplate = restTemplate;
    }

    @Override
    public CartItem addToCart(Long userId, Long productId, int quantity) {
        String url = "http://localhost:8082/api/products/" + productId;
        ProductResponse product = restTemplate.getForObject(url, ProductResponse.class);

        if (product == null) {
            throw new IllegalArgumentException("Product not found with id " + productId);
        }

        Cart cart = cartRepository.findByUserId(userId);
        if (cart == null) {
            cart = new Cart(userId);
        }

        Optional<CartItem> existingOpt = cart.getItems().stream()
                .filter(item -> item.getProductId().equals(productId))
                .findFirst();

        CartItem item;
        if (existingOpt.isPresent()) {
            item = existingOpt.get();
            item.setQuantity(item.getQuantity() + quantity);
        } else {
            item = new CartItem();
            item.setUserId(String.valueOf(userId)); // Kept for backwards compatibility if needed
            item.setProductId(productId);
            item.setProductName(product.name);
            item.setPrice(product.price);
            item.setQuantity(quantity);
            item.setCreatedAt(LocalDateTime.now());
            cart.getItems().add(item);
        }

        double totalPrice = item.getPrice() * item.getQuantity();
        item.setTotalPrice(totalPrice);

        cartRepository.save(cart);
        return item;
    }

    @Override
    @Transactional(readOnly = true)
    public List<CartItem> getCart(Long userId) {
        Cart cart = cartRepository.findByUserId(userId);
        return cart != null ? cart.getItems() : List.of();
    }

    @Override
    public void removeFromCart(Long userId, Long productId) {
        removeItem(userId, productId);
    }

    @Override
    public void removeItem(Long userId, Long productId) {
        Cart cart = cartRepository.findByUserId(userId);
        if (cart == null) {
            throw new RuntimeException("Cart not found");
        }
        if (cart.getItems() == null) {
            throw new RuntimeException("Cart items null");
        }
        if (productId == null) {
            throw new IllegalArgumentException("Product ID cannot be null");
        }

        // Remove only the item(s) matching this productId (one CartItem per product in this model)
        boolean removed = cart.getItems().removeIf(item ->
                productId.equals(item.getProductId())
        );

        if (!removed) {
            throw new RuntimeException("Product not found in cart");
        }

        cartRepository.save(cart);
    }

    @Override
    public void clearCart(Long userId) {
        Cart cart = cartRepository.findByUserId(userId);
        if (cart == null) {
            return; // idempotent: nothing to clear
        }
        if (cart.getItems() != null) {
            cart.getItems().clear();
        }
        cartRepository.save(cart);
    }

    // DTO for product-service response
    public static class ProductResponse {
        public String name;
        public double price;

        public ProductResponse() {
        }
    }
}

