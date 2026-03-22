package com.example.adminservice.service;

import com.example.adminservice.dto.OrderResponse;
import com.example.adminservice.feign.NotificationServiceClient;
import com.example.adminservice.feign.OrderServiceClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Map;

@Service
public class AdminService {

    private static final Logger log = LoggerFactory.getLogger(AdminService.class);

    private final OrderServiceClient orderServiceClient;
    private final NotificationServiceClient notificationServiceClient;

    // Valid transitions: PLACED->CONFIRMED, CONFIRMED->SHIPPED, SHIPPED->ON_THE_WAY, ON_THE_WAY->DELIVERED
    private static final Map<String, String> VALID_TRANSITIONS = Map.of(
            "PLACED", "CONFIRMED",
            "CONFIRMED", "SHIPPED",
            "SHIPPED", "ON_THE_WAY",
            "ON_THE_WAY", "DELIVERED"
    );

    public AdminService(OrderServiceClient orderServiceClient,
                        NotificationServiceClient notificationServiceClient) {
        this.orderServiceClient = orderServiceClient;
        this.notificationServiceClient = notificationServiceClient;
    }

    public OrderResponse updateOrderStatus(Long orderId, String newStatus, String adminId) {
        adminId = adminId != null ? adminId : "admin";
        newStatus = newStatus != null ? newStatus.toUpperCase() : "";

        OrderResponse order = orderServiceClient.getOrder(orderId);
        if (order == null) throw new RuntimeException("Order not found: " + orderId);

        String oldStatus = order.getStatus() != null ? order.getStatus().toUpperCase() : "UNKNOWN";

        if ("DELIVERED".equals(oldStatus) || "CANCELLED".equals(oldStatus)) {
            throw new RuntimeException("Cannot update order in final state: " + oldStatus);
        }

        String expectedNext = VALID_TRANSITIONS.get(oldStatus);
        if (expectedNext == null || !expectedNext.equals(newStatus)) {
            throw new RuntimeException("Invalid transition: " + oldStatus + " -> " + newStatus +
                    ". Expected: " + expectedNext);
        }

        OrderResponse updated = orderServiceClient.updateStatus(orderId, newStatus);

        log.info("adminId={} orderId={} oldStatus={} newStatus={} timestamp={}",
                adminId, orderId, oldStatus, newStatus, LocalDateTime.now());

        notifyOrder(order.getUserId(), orderId, newStatus);

        return updated;
    }

    private void notifyOrder(String userId, Long orderId, String status) {
        try {
            String type = "ORDER_" + status;
            String message = switch (status) {
                case "CONFIRMED" -> "Your order #" + orderId + " has been confirmed.";
                case "SHIPPED" -> "Your order #" + orderId + " has been shipped.";
                case "ON_THE_WAY" -> "Your order #" + orderId + " is out for delivery.";
                case "DELIVERED" -> "Your order #" + orderId + " has been delivered.";
                default -> "Order #" + orderId + " status updated to " + status;
            };
            notificationServiceClient.notify(Map.of(
                    "userId", userId != null ? userId : "",
                    "message", message,
                    "type", type,
                    "orderId", orderId != null ? orderId : 0
            ));
        } catch (Exception e) {
            log.warn("Notification failed for order {}: {}", orderId, e.getMessage());
        }
    }
}
