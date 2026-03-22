package com.example.productservice.repository;

import com.example.productservice.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Long> {

    List<Product> findByCategory(String category);
    List<Product> findByCategoryIgnoreCase(String category);

    List<Product> findByBrand(String brand);

    List<Product> findByPriceBetween(double min, double max);

    List<Product> findByNameContainingIgnoreCase(String name);
}

