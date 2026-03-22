package com.example.orderservice.service;

import com.example.orderservice.entity.Order;
import com.example.orderservice.entity.OrderStatus;

import java.util.List;

public interface OrderService {

    Order placeOrder(String userId, Long productId, int quantity, String shippingAddressSnapshot);

    List<Order> getOrdersByUser(String userId);

    List<Order> getAllOrders();

    Order updateStatus(Long orderId, OrderStatus status);

    Order getById(Long orderId);

    void cancelOrder(Long orderId);
}

