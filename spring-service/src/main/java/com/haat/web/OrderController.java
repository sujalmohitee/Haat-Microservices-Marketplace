package com.haat.web;

import com.haat.model.Order;
import com.haat.service.OrderService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {
    public record OrderReq(@NotNull Long productId, @Min(1) int quantity, String cardNumber) {}

    private final OrderService orders;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Order place(@AuthenticationPrincipal Long userId, @Valid @RequestBody OrderReq req) {
        return orders.place(userId, req.productId(), req.quantity(), req.cardNumber());
    }

    @GetMapping
    public List<Order> mine(@AuthenticationPrincipal Long userId) {
        return orders.forUser(userId);
    }
}
