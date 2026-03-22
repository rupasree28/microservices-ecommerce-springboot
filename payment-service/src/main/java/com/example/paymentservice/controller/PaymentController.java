package com.example.paymentservice.controller;

import com.example.paymentservice.controller.dto.PayRequest;
import com.example.paymentservice.controller.dto.ProcessPaymentRequest;
import com.example.paymentservice.entity.Payment;
import com.example.paymentservice.service.PaymentService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    /**
     * Fake payment processing - no real money. Returns SUCCESS for demo.
     */
    @PostMapping("/process")
    public ResponseEntity<?> processPayment(Authentication authentication,
                                            @RequestBody(required = false) ProcessPaymentRequest request) {
        return ResponseEntity.ok(java.util.Map.of("status", "SUCCESS"));
    }

    @PostMapping("/pay")
    public ResponseEntity<Payment> pay(Authentication authentication, @RequestBody PayRequest request) {
        String userId = authentication.getName();
        Payment payment = paymentService.pay(request.getOrderId(), userId, request.getAmount());
        return ResponseEntity.ok(payment);
    }

    @GetMapping("/order/{orderId}")
    public ResponseEntity<?> getPaymentByOrder(@PathVariable Long orderId) {
        try {
            Payment payment = paymentService.getPaymentByOrder(orderId);
            return ResponseEntity.ok(payment);
        } catch (RuntimeException e) {
            return ResponseEntity.status(404).body(e.getMessage());
        }
    }

    @GetMapping("/my")
    public ResponseEntity<List<Payment>> getMyPayments(Authentication authentication) {
        String userId = authentication.getName();
        return ResponseEntity.ok(paymentService.getPaymentsByUser(userId));
    }
}

