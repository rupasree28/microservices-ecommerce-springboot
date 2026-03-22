package com.example.adminservice.feign;

import com.example.adminservice.dto.OrderResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

@FeignClient(name = "order-service")
public interface OrderServiceClient {

    @GetMapping("/api/orders/{id}")
    OrderResponse getOrder(@PathVariable("id") Long orderId);

    @PutMapping("/api/orders/{id}/status")
    OrderResponse updateStatus(@PathVariable("id") Long orderId, @RequestParam("status") String status);
}
