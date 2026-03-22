package com.example.productservice.config;

import com.example.productservice.entity.Product;
import com.example.productservice.repository.ProductRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final ProductRepository productRepository;

    public DataInitializer(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @Override
    public void run(String... args) {
        if (productRepository.count() > 0) {
            return;
        }

        Product iphone = new Product();
        iphone.setName("iPhone 15");
        iphone.setDescription("Latest Apple iPhone with A16 chip");
        iphone.setBrand("Apple");
        iphone.setCategory("Electronics");
        iphone.setPrice(80000);
        iphone.setDiscount(0);
        iphone.setStock(50);
        iphone.setRating(4.8);
        iphone.setSellerId("seller_apple");
        iphone.setImageUrl("/images/iphone.svg");
        iphone.setCreatedAt(LocalDateTime.now());

        Product samsung = new Product();
        samsung.setName("Samsung Galaxy S24");
        samsung.setDescription("Flagship Samsung smartphone");
        samsung.setBrand("Samsung");
        samsung.setCategory("Electronics");
        samsung.setPrice(75000);
        samsung.setDiscount(0);
        samsung.setStock(70);
        samsung.setRating(4.6);
        samsung.setSellerId("seller_samsung");
        samsung.setImageUrl("/images/samsung.svg");
        samsung.setCreatedAt(LocalDateTime.now());

        Product shoes = new Product();
        shoes.setName("Running Shoes");
        shoes.setDescription("Comfortable running shoes");
        shoes.setBrand("Nike");
        shoes.setCategory("Footwear");
        shoes.setPrice(3000);
        shoes.setDiscount(0);
        shoes.setStock(100);
        shoes.setRating(4.3);
        shoes.setSellerId("seller_nike");
        shoes.setImageUrl("/images/shoes.svg");
        shoes.setCreatedAt(LocalDateTime.now());

        Product laptop = new Product();
        laptop.setName("Gaming Laptop");
        laptop.setDescription("High performance gaming laptop");
        laptop.setBrand("Dell");
        laptop.setCategory("Electronics");
        laptop.setPrice(90000);
        laptop.setDiscount(0);
        laptop.setStock(30);
        laptop.setRating(4.7);
        laptop.setSellerId("seller_dell");
        laptop.setImageUrl("/images/laptop.svg");
        laptop.setCreatedAt(LocalDateTime.now());

        Product headphones = new Product();
        headphones.setName("Wireless Headphones");
        headphones.setDescription("Noise cancelling wireless headphones");
        headphones.setBrand("Sony");
        headphones.setCategory("Electronics");
        headphones.setPrice(2500);
        headphones.setDiscount(0);
        headphones.setStock(80);
        headphones.setRating(4.5);
        headphones.setSellerId("seller_sony");
        headphones.setImageUrl("/images/headphones.svg");
        headphones.setCreatedAt(LocalDateTime.now());

        List<Product> products = Arrays.asList(
                iphone, samsung, shoes, laptop, headphones
        );

        productRepository.saveAll(products);
    }
}

