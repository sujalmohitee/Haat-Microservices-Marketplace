package com.haat.service;

import java.math.BigDecimal;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/** Mock payment gateway. Swap the body of charge() for Razorpay/Stripe to go real. */
@Service
public class PaymentService {
    public static final String DECLINED_TEST_CARD = "4000000000000002";

    public String charge(BigDecimal amount, String cardNumber) {
        if (cardNumber == null || cardNumber.isBlank()) {
            throw new ResponseStatusException(HttpStatus.PAYMENT_REQUIRED, "Enter a card number to pay");
        }
        if (DECLINED_TEST_CARD.equals(cardNumber.replace(" ", ""))) {
            throw new ResponseStatusException(HttpStatus.PAYMENT_REQUIRED, "Card declined. Try another card");
        }
        return "PAY-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }
}
