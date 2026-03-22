package com.example.orderservice.service.impl;

import com.example.orderservice.entity.Order;
import com.example.orderservice.entity.OrderStatus;
import com.example.orderservice.feign.NotificationClient;
import com.example.orderservice.repository.OrderRepository;
import com.example.orderservice.service.OrderService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
@Transactional
public class OrderServiceImpl implements OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderServiceImpl.class);

    private final OrderRepository orderRepository;
    private final RestTemplate restTemplate;
    private final NotificationClient notificationClient;

    public OrderServiceImpl(OrderRepository orderRepository, RestTemplate restTemplate,
                            NotificationClient notificationClient) {
        this.orderRepository = orderRepository;
        this.restTemplate = restTemplate;
        this.notificationClient = notificationClient;
    }

    @Override
    public Order placeOrder(String userId, Long productId, int quantity, String shippingAddressSnapshot) {
        String url = "http://localhost:8082/api/products/" + productId;
        ProductResponse product = restTemplate.getForObject(url, ProductResponse.class);

        if (product == null) {
            throw new IllegalArgumentException("Product not found with id " + productId);
        }

        double price = product.getPrice();
        double total = price * quantity;

        Order order = new Order();
        order.setUserId(userId);
        order.setProductId(productId);
        order.setProductName(product.getName());
        order.setQuantity(quantity);
        order.setPrice(price);
        order.setTotalAmount(total);
        order.setStatus(OrderStatus.PLACED);
        order.setOrderStatus(OrderStatus.PLACED.name());
        order.setShippingAddressSnapshot(shippingAddressSnapshot);

        // Basic delivery ETA calculation – assume same-state baseline (4 days).
        LocalDate createdDate = LocalDate.now();
        order.setEstimatedDeliveryDate(createdDate.plusDays(4));

        // Simple tracking id
        order.setTrackingId("TRK" + System.currentTimeMillis());

        order.setCreatedAt(LocalDateTime.now());

        Order saved = orderRepository.save(order);
        try {
            notificationClient.notify(Map.of(
                    "userId", userId,
                    "message", "Your order #" + saved.getId() + " has been placed.",
                    "type", "ORDER_PLACED",
                    "orderId", saved.getId()
            ));
        } catch (Exception e) {
            log.warn("Notification failed for order {}: {}", saved.getId(), e.getMessage());
        }
        return saved;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Order> getOrdersByUser(String userId) {
        return orderRepository.findByUserId(userId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Order> getAllOrders() {
        return orderRepository.findAll();
    }

    @Override
    public Order updateStatus(Long orderId, OrderStatus status) {
        Optional<Order> optionalOrder = orderRepository.findById(orderId);
        if (optionalOrder.isEmpty()) {
            return null;
        }
        Order order = optionalOrder.get();
        order.setStatus(status);
        order.setOrderStatus(status.name());
        return orderRepository.save(order);
    }

    @Override
    public Order getById(Long orderId) {
        return orderRepository.findById(orderId).orElse(null);
    }

    @Override
    public void cancelOrder(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));
        OrderStatus status = order.getStatus();
        if (status == OrderStatus.SHIPPED || status == OrderStatus.ON_THE_WAY
                || status == OrderStatus.OUT_FOR_DELIVERY || status == OrderStatus.DELIVERED) {
            throw new RuntimeException("Order cannot be cancelled");
        }
        order.setStatus(OrderStatus.CANCELLED);
        order.setOrderStatus(OrderStatus.CANCELLED.name());
        orderRepository.save(order);
        try {
            notificationClient.notify(Map.of(
                    "userId", order.getUserId(),
                    "message", "Your order #" + orderId + " has been cancelled.",
                    "type", "ORDER_CANCELLED",
                    "orderId", orderId
            ));
        } catch (Exception e) {
            log.warn("Notification failed for cancel order {}: {}", orderId, e.getMessage());
        }
    }

    // Simple DTO for product-service response
    public static class ProductResponse {
        private String name;
        private double price;

        public ProductResponse() {
        }

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public double getPrice() {
            return price;
        }

        public void setPrice(double price) {
            this.price = price;
        }
    }
}

