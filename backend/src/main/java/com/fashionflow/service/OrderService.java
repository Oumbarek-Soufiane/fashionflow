package com.fashionflow.service;

import com.fashionflow.dto.*;
import com.fashionflow.entity.*;
import com.fashionflow.repository.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class OrderService {

    private final OrderRepository     orderRepo;
    private final ProductRepository   productRepo;
    private final UserRepository      userRepo;
    private final ObjectMapper        objectMapper;
    private final ProductService      productService;

    // ── Kafka is OPTIONAL — null when Kafka is not configured ──
    // We use @Autowired(required=false) via constructor injection workaround
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private org.springframework.kafka.core.KafkaTemplate<String, Object> kafka;

    @Transactional
    public OrderDTO createOrder(CheckoutRequest request, UUID userId) {
        User user = userRepo.findById(userId)
            .orElseThrow(() -> new NoSuchElementException("User not found: " + userId));

        Order order = Order.builder()
            .user(user)
            .status(Order.OrderStatus.PENDING)
            .shippingAddressJson(toJson(request.shippingAddress()))
            .build();

        BigDecimal total = BigDecimal.ZERO;
        List<OrderItem> items = new ArrayList<>();

        for (CheckoutItemRequest itemReq : request.items()) {
            Product product = productRepo.findById(itemReq.productId())
                .orElseThrow(() -> new NoSuchElementException("Product not found: " + itemReq.productId()));

            // Validate size
            Product.Size size;
            try {
                size = Product.Size.valueOf(itemReq.size().toUpperCase().trim());
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException("Invalid size: " + itemReq.size() +
                    ". Valid sizes: XS, S, M, L, XL, XXL");
            }

            // Decrement stock
            int updated = productRepo.decrementStock(product.getId(), itemReq.quantity());
            if (updated == 0) {
                throw new IllegalStateException("Insufficient stock for: " + product.getName() +
                    " (requested: " + itemReq.quantity() + ", available: " + product.getStockQuantity() + ")");
            }

            OrderItem item = OrderItem.builder()
                .order(order)
                .product(product)
                .selectedSize(size)
                .quantity(itemReq.quantity())
                .unitPrice(product.getPrice())
                .build();

            items.add(item);
            total = total.add(product.getPrice().multiply(BigDecimal.valueOf(itemReq.quantity())));
        }

        order.setItems(items);
        order.setTotalAmount(total);
        Order saved = orderRepo.save(order);

        log.info("Order {} created successfully for user {} — total: {}",
            saved.getId(), userId, total);

        // Kafka is optional — send event only if Kafka is configured
        sendKafkaEvent("order.created", Map.of(
            "orderId", saved.getId().toString(),
            "userId",  userId.toString(),
            "total",   total.toString()
        ));

        return toDTO(saved);
    }

    public Page<OrderDTO> getMyOrders(UUID userId, int page) {
        return orderRepo.findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(page, 10))
            .map(this::toDTO);
    }

    public Page<OrderDTO> getAllOrders(int page) {
        return orderRepo.findAllByOrderByCreatedAtDesc(PageRequest.of(page, 20))
            .map(this::toDTO);
    }

    @Transactional
    public OrderDTO updateStatus(UUID orderId, String status) {
        Order order = orderRepo.findById(orderId)
            .orElseThrow(() -> new NoSuchElementException("Order not found: " + orderId));
        order.setStatus(Order.OrderStatus.valueOf(status.toUpperCase()));
        return toDTO(orderRepo.save(order));
    }

    @Transactional
    public void confirmPayment(String paymentIntentId) {
        orderRepo.findByStripePaymentIntentId(paymentIntentId).ifPresent(order -> {
            order.setStatus(Order.OrderStatus.PAID);
            orderRepo.save(order);
            log.info("Order {} confirmed as PAID via webhook", order.getId());
            sendKafkaEvent("payment.confirmed", Map.of("orderId", order.getId().toString()));
        });
    }

    // ── Safe Kafka send — no-ops when Kafka not configured ───
    private void sendKafkaEvent(String topic, Object payload) {
        if (kafka == null) {
            log.debug("Kafka not configured — skipping event '{}'. This is fine for local dev.", topic);
            return;
        }
        try {
            kafka.send(topic, payload);
            log.debug("Kafka event sent: {}", topic);
        } catch (Exception e) {
            log.warn("Kafka event '{}' failed (non-critical): {}", topic, e.getMessage());
        }
    }

    // ── DTO mapping ───────────────────────────────────────────
    OrderDTO toDTO(Order o) {
        ShippingAddressDTO address = fromJson(o.getShippingAddressJson());
        return new OrderDTO(
            o.getId(),
            o.getItems().stream().map(i -> new OrderItemDTO(
                productService.toDTO(i.getProduct()),
                i.getSelectedSize().name(),
                i.getQuantity(),
                i.getUnitPrice()
            )).toList(),
            o.getStatus().name(),
            o.getTotalAmount(),
            address,
            o.getStripePaymentIntentId(),
            o.getCreatedAt()
        );
    }

    private String toJson(Object obj) {
        try { return objectMapper.writeValueAsString(obj); }
        catch (Exception e) { return "{}"; }
    }

    private ShippingAddressDTO fromJson(String json) {
        if (json == null || json.isBlank()) return null;
        try { return objectMapper.readValue(json, ShippingAddressDTO.class); }
        catch (Exception e) { return null; }
    }
}