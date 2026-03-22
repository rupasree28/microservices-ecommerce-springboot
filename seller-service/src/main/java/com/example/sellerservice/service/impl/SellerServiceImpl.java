package com.example.sellerservice.service.impl;

import com.example.sellerservice.entity.Seller;
import com.example.sellerservice.repository.SellerRepository;
import com.example.sellerservice.service.SellerService;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class SellerServiceImpl implements SellerService {

    private final SellerRepository sellerRepository;

    public SellerServiceImpl(SellerRepository sellerRepository) {
        this.sellerRepository = sellerRepository;
    }

    @Override
    public Seller createSeller(Seller seller) {
        Optional<Seller> existing = sellerRepository.findByUsername(seller.getUsername());
        if (existing.isPresent()) {
            return existing.get();
        }
        return sellerRepository.save(seller);
    }

    @Override
    public Seller getMyProfile(String username) {
        return sellerRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("Seller not found: " + username));
    }

    @Override
    public Seller updateSeller(String username, Seller updated) {
        Seller existing = getMyProfile(username);
        existing.setStoreName(updated.getStoreName());
        existing.setEmail(updated.getEmail());
        existing.setPhone(updated.getPhone());
        existing.setAddress(updated.getAddress());
        return sellerRepository.save(existing);
    }

    @Override
    public List<Seller> getAllSellers() {
        return sellerRepository.findAll();
    }
}

