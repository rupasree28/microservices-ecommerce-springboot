package com.example.productservice.controller;

import com.example.productservice.entity.Product;
import com.example.productservice.service.ProductService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    // Public browse endpoints

    @GetMapping
    public ResponseEntity<List<Product>> getAllProducts(
            @RequestParam(value = "category", required = false) String category,
            @RequestParam(value = "keyword", required = false) String keyword) {
        if (category != null || keyword != null) {
            List<Product> products = productService.filterProducts(category, null, null, null, keyword);
            return ResponseEntity.ok(products);
        }
        return ResponseEntity.ok(productService.getAllProducts());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Product> getProductById(@PathVariable Long id) {
        Product product = productService.getProductById(id);
        if (product == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(product);
    }

    @GetMapping("/search")
    public ResponseEntity<List<Product>> searchProducts(@RequestParam("keyword") String keyword) {
        List<Product> products = productService.filterProducts(null, null, null, null, keyword);
        return ResponseEntity.ok(products);
    }

    @GetMapping("/filter")
    public ResponseEntity<List<Product>> filterProducts(@RequestParam(value = "category", required = false) String category,
                                                        @RequestParam(value = "brand", required = false) String brand,
                                                        @RequestParam(value = "min", required = false) Double minPrice,
                                                        @RequestParam(value = "max", required = false) Double maxPrice,
                                                        @RequestParam(value = "keyword", required = false) String keyword) {
        List<Product> products = productService.filterProducts(category, brand, minPrice, maxPrice, keyword);
        return ResponseEntity.ok(products);
    }

    // Secured seller endpoints

    @PostMapping
    public ResponseEntity<Product> createProduct(@RequestBody Product product, Authentication authentication) {
        String sellerId = authentication != null ? authentication.getName() : null;
        product.setSellerId(sellerId);
        Product created = productService.createProduct(product);
        return ResponseEntity.created(URI.create("/api/products/" + created.getId())).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Product> updateProduct(@PathVariable Long id,
                                                 @RequestBody Product product,
                                                 Authentication authentication) {
        String sellerId = authentication != null ? authentication.getName() : null;
        product.setSellerId(sellerId);
        Product updated = productService.updateProduct(id, product);
        if (updated == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProduct(@PathVariable Long id) {
        productService.deleteProduct(id);
        return ResponseEntity.noContent().build();
    }
}

