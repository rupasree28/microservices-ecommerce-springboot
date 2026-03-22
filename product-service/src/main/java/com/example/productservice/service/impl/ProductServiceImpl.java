package com.example.productservice.service.impl;

import com.example.productservice.entity.Product;
import com.example.productservice.repository.ProductRepository;
import com.example.productservice.service.ProductService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
@Transactional
public class ProductServiceImpl implements ProductService {

    private final ProductRepository productRepository;

    public ProductServiceImpl(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @Override
    public Product createProduct(Product product) {
        if (product.getCreatedAt() == null) {
            product.setCreatedAt(LocalDateTime.now());
        }
        return productRepository.save(product);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public Product getProductById(Long id) {
        Optional<Product> optionalProduct = productRepository.findById(id);
        return optionalProduct.orElse(null);
    }

    @Override
    public Product updateProduct(Long id, Product product) {
        Product existing = getProductById(id);
        if (existing == null) {
            return null;
        }
        existing.setName(product.getName());
        existing.setDescription(product.getDescription());
        existing.setBrand(product.getBrand());
        existing.setCategory(product.getCategory());
        existing.setPrice(product.getPrice());
        existing.setDiscount(product.getDiscount());
        existing.setStock(product.getStock());
        existing.setRating(product.getRating());
        existing.setImageUrl(product.getImageUrl());
        // sellerId and createdAt remain unchanged
        return productRepository.save(existing);
    }

    @Override
    public void deleteProduct(Long id) {
        productRepository.deleteById(id);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Product> filterProducts(String category,
                                        String brand,
                                        Double minPrice,
                                        Double maxPrice,
                                        String keyword) {

        boolean onlyCategory = category != null && !category.isBlank()
                && (brand == null || brand.isBlank())
                && minPrice == null
                && maxPrice == null
                && (keyword == null || keyword.isBlank());
        if (onlyCategory) {
            return productRepository.findByCategoryIgnoreCase(category.trim());
        }

        List<Product> products = new ArrayList<>(productRepository.findAll());

        List<Product> filtered = new ArrayList<>();
        for (Product product : products) {
            boolean matches = true;

            if (category != null && !category.isBlank()) {
                String pc = product.getCategory();
                matches = matches && pc != null && category.trim().equalsIgnoreCase(pc);
            }
            if (brand != null && !brand.isBlank()) {
                String pb = product.getBrand();
                matches = matches && pb != null && brand.trim().equalsIgnoreCase(pb);
            }
            if (minPrice != null) {
                matches = matches && product.getPrice() >= minPrice;
            }
            if (maxPrice != null) {
                matches = matches && product.getPrice() <= maxPrice;
            }
            if (keyword != null && !keyword.isBlank()) {
                String lower = keyword.toLowerCase();
                matches = matches && (
                        (product.getName() != null && product.getName().toLowerCase().contains(lower)) ||
                        (product.getDescription() != null && product.getDescription().toLowerCase().contains(lower))
                );
            }

            if (matches) {
                filtered.add(product);
            }
        }

        return filtered;
    }
}

