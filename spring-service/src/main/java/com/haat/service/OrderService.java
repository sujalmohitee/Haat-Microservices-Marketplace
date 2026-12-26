package com.haat.service;

import com.haat.model.Order;
import com.haat.model.Product;
import com.haat.repo.OrderRepository;
import com.haat.repo.ProductRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class OrderService {
    private final ProductRepository products;
    private final OrderRepository orders;
    private final PaymentService payments;

    /**
     * Lock the product row, check stock, charge, then reduce stock, all in one transaction.
     * If payment throws, the transaction rolls back and stock is untouched.
     */
    @Transactional
    public Order place(Long userId, Long productId, int quantity, String cardNumber) {
        Product product = products.findByIdForUpdate(productId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));
        if (product.getStock() < quantity) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only " + product.getStock() + " left in stock");
        }
        BigDecimal total = product.getPrice().multiply(BigDecimal.valueOf(quantity));
        String paymentRef = payments.charge(total, cardNumber);
        product.setStock(product.getStock() - quantity);
        return orders.save(Order.builder()
            .userId(userId).productId(productId).productName(product.getName())
            .quantity(quantity).total(total).status("PAID").paymentRef(paymentRef)
            .createdAt(Instant.now()).build());
    }

    public List<Order> forUser(Long userId) {
        return orders.findByUserIdOrderByCreatedAtDesc(userId);
    }
}
