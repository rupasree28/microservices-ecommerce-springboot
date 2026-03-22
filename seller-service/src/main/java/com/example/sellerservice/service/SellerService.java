package com.example.sellerservice.service;

import com.example.sellerservice.entity.Seller;

import java.util.List;

public interface SellerService {
    Seller createSeller(Seller seller);

    Seller getMyProfile(String username);

    Seller updateSeller(String username, Seller updated);

    List<Seller> getAllSellers();
}

