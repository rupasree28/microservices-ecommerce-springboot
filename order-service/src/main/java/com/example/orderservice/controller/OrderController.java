package com.example.orderservice.controller;

import com.example.orderservice.controller.dto.PlaceOrderRequest;
import com.example.orderservice.controller.dto.OrderTrackingResponse;
import com.example.orderservice.entity.Order;
import com.example.orderservice.entity.OrderStatus;
import com.example.orderservice.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping("/place")
    public ResponseEntity<Order> placeOrder(@Valid @RequestBody PlaceOrderRequest request,
                                            Authentication authentication) {
        String userId = authentication.getName();
        Order order = orderService.placeOrder(userId, request.getProductId(), request.getQuantity(), request.getShippingAddressSnapshot());
        return ResponseEntity.created(URI.create("/api/orders/" + order.getId())).body(order);
    }

    @GetMapping("/my")
    public ResponseEntity<List<Order>> getMyOrders(Authentication authentication) {
        String userId = authentication.getName();
        List<Order> orders = orderService.getOrdersByUser(userId);
        return ResponseEntity.ok(orders);
    }

    @GetMapping
    public ResponseEntity<List<Order>> getAllOrders() {
        return ResponseEntity.ok(orderService.getAllOrders());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Order> getOrder(@PathVariable Long id) {
        Order order = orderService.getById(id);
        if (order == null) return ResponseEntity.notFound().build();
        return ResponseEntity.ok(order);
    }

    @PutMapping("/{orderId}/cancel")
    public ResponseEntity<?> cancelOrder(@PathVariable Long orderId, Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).build();
        }
        Order order = orderService.getById(orderId);
        if (order == null) {
            return ResponseEntity.notFound().build();
        }
        if (!authentication.getName().equals(order.getUserId())) {
            return ResponseEntity.status(403).body(java.util.Map.of("error", "Not authorized to cancel this order"));
        }
        try {
            orderService.cancelOrder(orderId);
            return ResponseEntity.ok(java.util.Map.of("message", "Order cancelled successfully"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(java.util.Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(@PathVariable("id") Long id,
                                          @RequestParam("status") String statusStr) {
        try {
            OrderStatus status = OrderStatus.valueOf(statusStr.toUpperCase());
            Order updated = orderService.updateStatus(id, status);
            if (updated == null) {
                return ResponseEntity.notFound().build();
            }
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(java.util.Map.of("error", e.getClass().getName() + ": " + e.getMessage()));
        }
    }

    @GetMapping("/{id}/tracking")
    public ResponseEntity<OrderTrackingResponse> getTracking(@PathVariable("id") Long id) {
        Order order = orderService.getById(id);
        if (order == null) {
            return ResponseEntity.notFound().build();
        }

        OrderTrackingResponse resp = new OrderTrackingResponse();
        String status = order.getOrderStatus() != null ? order.getOrderStatus() : order.getStatus().name();
        resp.setStatus(status);
        resp.setTrackingId(order.getTrackingId());
        resp.setEstimatedDelivery(order.getEstimatedDeliveryDate());

        // Simple timeline based on status
        java.util.List<String> timeline = new java.util.ArrayList<>();
        timeline.add("Order placed");
        if (order.getStatus() == OrderStatus.CONFIRMED || order.getStatus() == OrderStatus.SHIPPED
                || order.getStatus() == OrderStatus.OUT_FOR_DELIVERY || order.getStatus() == OrderStatus.ON_THE_WAY
                || order.getStatus() == OrderStatus.DELIVERED) {
            timeline.add("Confirmed");
        }
        if (order.getStatus() == OrderStatus.SHIPPED
                || order.getStatus() == OrderStatus.OUT_FOR_DELIVERY || order.getStatus() == OrderStatus.ON_THE_WAY
                || order.getStatus() == OrderStatus.DELIVERED) {
            timeline.add("Shipped");
        }
        if (order.getStatus() == OrderStatus.OUT_FOR_DELIVERY || order.getStatus() == OrderStatus.ON_THE_WAY
                || order.getStatus() == OrderStatus.DELIVERED) {
            timeline.add("Out for delivery");
        }
        if (order.getStatus() == OrderStatus.DELIVERED) {
            timeline.add("Delivered");
        }
        resp.setTimeline(timeline);

        return ResponseEntity.ok(resp);
    }
}

