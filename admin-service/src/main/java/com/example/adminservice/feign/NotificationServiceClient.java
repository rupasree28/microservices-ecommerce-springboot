package com.example.adminservice.feign;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.Map;

@FeignClient(name = "notification-service", fallback = NotificationServiceClient.Fallback.class)
public interface NotificationServiceClient {

    @PostMapping("/api/notify")
    Object notify(@RequestBody Map<String, Object> request);

    @Component
    class Fallback implements NotificationServiceClient {
        @Override
        public Object notify(Map<String, Object> request) {
            return Map.of("fallback", true, "message", "Notification service temporarily unavailable");
        }
    }
}
