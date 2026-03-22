package com.example.sellerservice.controller;

import com.example.sellerservice.controller.dto.SellerRegisterRequest;
import com.example.sellerservice.controller.dto.UpdateSellerRequest;
import com.example.sellerservice.entity.Seller;
import com.example.sellerservice.service.SellerService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sellers")
public class SellerController {

    private final SellerService sellerService;

    public SellerController(SellerService sellerService) {
        this.sellerService = sellerService;
    }

    @PostMapping("/register")
    public ResponseEntity<Seller> register(Authentication authentication,
                                           @RequestBody SellerRegisterRequest request) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401).build();
        }
        String username = authentication.getName();
        if (username == null || username.isBlank()) {
            return ResponseEntity.status(401).build();
        }

        Seller seller = new Seller();
        seller.setUsername(username);
        seller.setStoreName(request.getStoreName());
        seller.setEmail(request.getEmail());
        seller.setPhone(request.getPhone());
        seller.setAddress(request.getAddress());
        seller.setVerified(false);

        return ResponseEntity.ok(sellerService.createSeller(seller));
    }

    @GetMapping("/me")
    public ResponseEntity<Seller> getMe(Authentication authentication) {
        String username = authentication.getName();
        return ResponseEntity.ok(sellerService.getMyProfile(username));
    }

    @PutMapping("/me")
    public ResponseEntity<Seller> updateMe(Authentication authentication,
                                           @RequestBody UpdateSellerRequest request) {
        String username = authentication.getName();

        Seller updated = new Seller();
        updated.setStoreName(request.getStoreName());
        updated.setEmail(request.getEmail());
        updated.setPhone(request.getPhone());
        updated.setAddress(request.getAddress());

        return ResponseEntity.ok(sellerService.updateSeller(username, updated));
    }

    @GetMapping
    public ResponseEntity<List<Seller>> getAllSellers() {
        return ResponseEntity.ok(sellerService.getAllSellers());
    }
}

