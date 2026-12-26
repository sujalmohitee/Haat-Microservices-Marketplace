package com.haat;

import com.haat.model.Product;
import com.haat.repo.ProductRepository;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class HaatApplication {
    public static void main(String[] args) {
        SpringApplication.run(HaatApplication.class, args);
    }

    /** Seeds a few products on first run so the storefront is not empty. */
    @Bean
    CommandLineRunner seed(ProductRepository products) {
        return args -> {
            if (products.count() > 0) return;
            products.saveAll(List.of(
                p("Vintage Film Camera", "35mm rangefinder, fully working, leather case included.", "4500", 3),
                p("Mechanical Keyboard", "75% layout, hot-swappable switches, PBT keycaps.", "3200", 10),
                p("Handloom Cotton Jacket", "Hand-woven in Maheshwar. Size M.", "2200", 5),
                p("Brass Diya Set", "Set of 6 hand-cast brass lamps.", "850", 25),
                p("Used Data Structures Book Bundle", "CLRS, Skiena and Cracking the Coding Interview.", "1200", 2),
                p("27-inch Monitor", "1440p IPS, 75Hz, one year old.", "9800", 1)));
        };
    }

    private static Product p(String name, String desc, String price, int stock) {
        return Product.builder().name(name).description(desc).price(new BigDecimal(price)).stock(stock).build();
    }
}
