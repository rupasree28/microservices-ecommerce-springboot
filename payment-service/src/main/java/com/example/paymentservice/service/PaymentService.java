package com.example.paymentservice.service;

import com.example.paymentservice.entity.Payment;

import java.util.List;

public interface PaymentService {
    Payment pay(Long orderId, String userId, Double amount);

    Payment getPaymentByOrder(Long orderId);

    List<Payment> getPaymentsByUser(String userId);
}

