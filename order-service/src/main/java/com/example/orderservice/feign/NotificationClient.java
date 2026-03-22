package com.example.orderservice.feign;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.Map;

@FeignClient(name = "notification-service", fallback = NotificationClient.Fallback.class)
public interface NotificationClient {

    @PostMapping("/api/notify")
    Object notify(@RequestBody Map<String, Object> request);

    @org.springframework.stereotype.Component
    class Fallback implements NotificationClient {
        @Override
        public Object notify(Map<String, Object> request) {
            return Map.of("fallback", true);
        }
    }
}
