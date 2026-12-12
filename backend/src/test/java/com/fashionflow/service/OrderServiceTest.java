package com.fashionflow.service;

import com.fashionflow.dto.CheckoutItemRequest;
import com.fashionflow.dto.CheckoutRequest;
import com.fashionflow.dto.OrderDTO;
import com.fashionflow.dto.ShippingAddressDTO;
import com.fashionflow.entity.Order;
import com.fashionflow.entity.Product;
import com.fashionflow.entity.User;
import com.fashionflow.repository.OrderRepository;
import com.fashionflow.repository.ProductRepository;
import com.fashionflow.repository.UserRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Checkout and order-status rules, with the repositories mocked. */
@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock OrderRepository orderRepo;
    @Mock ProductRepository productRepo;
    @Mock UserRepository userRepo;
    @Mock ProductService productService;

    private OrderService service;

    private final UUID userId = UUID.randomUUID();
    private final User user = User.builder().id(userId).email("amine@fashionflow.ma").role(User.UserRole.USER).build();
    private final ShippingAddressDTO address =
        new ShippingAddressDTO("Amine B.", "12 Rue Atlas", "Casablanca", "Casablanca-Settat", "20000", "Morocco");

    private Product dress;
    private Product jacket;

    @BeforeEach
    void setUp() {
        service = new OrderService(orderRepo, productRepo, userRepo, new ObjectMapper(), productService);
        dress = Product.builder().id(UUID.randomUUID()).name("Linen dress").price(new BigDecimal("349.90")).stockQuantity(5).build();
        jacket = Product.builder().id(UUID.randomUUID()).name("Denim jacket").price(new BigDecimal("499.00")).stockQuantity(1).build();
    }

    private void savedOrdersGetAnId() {
        when(orderRepo.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            if (o.getId() == null) o.setId(UUID.randomUUID());
            return o;
        });
    }

    @Test
    @DisplayName("checkout totals the basket, reserves stock and keeps the shipping address")
    void createsOrder() {
        when(userRepo.findById(userId)).thenReturn(Optional.of(user));
        when(productRepo.findById(dress.getId())).thenReturn(Optional.of(dress));
        when(productRepo.findById(jacket.getId())).thenReturn(Optional.of(jacket));
        when(productRepo.decrementStock(any(UUID.class), anyInt())).thenReturn(1);
        savedOrdersGetAnId();

        OrderDTO order = service.createOrder(new CheckoutRequest(List.of(
            new CheckoutItemRequest(dress.getId(), "m", 2),
            new CheckoutItemRequest(jacket.getId(), " XL ", 1)
        ), address), userId);

        // 2 × 349.90 + 1 × 499.00
        assertThat(order.totalAmount()).isEqualByComparingTo("1198.80");
        assertThat(order.status()).isEqualTo("PENDING");
        assertThat(order.shippingAddress()).isEqualTo(address);
        assertThat(order.items()).extracting(i -> i.selectedSize()).containsExactly("M", "XL");
        verify(productRepo).decrementStock(dress.getId(), 2);
        verify(productRepo).decrementStock(jacket.getId(), 1);
    }

    @Test
    @DisplayName("each line keeps the price paid, even if the product price changes later")
    void storesUnitPrice() {
        when(userRepo.findById(userId)).thenReturn(Optional.of(user));
        when(productRepo.findById(dress.getId())).thenReturn(Optional.of(dress));
        when(productRepo.decrementStock(any(UUID.class), anyInt())).thenReturn(1);
        savedOrdersGetAnId();

        service.createOrder(new CheckoutRequest(List.of(new CheckoutItemRequest(dress.getId(), "S", 1)), address), userId);

        ArgumentCaptor<Order> saved = ArgumentCaptor.forClass(Order.class);
        verify(orderRepo).save(saved.capture());
        assertThat(saved.getValue().getItems().get(0).getUnitPrice()).isEqualByComparingTo("349.90");
        assertThat(saved.getValue().getUser()).isSameAs(user);
    }

    @Test
    @DisplayName("an unknown size is refused before any stock is touched")
    void rejectsInvalidSize() {
        when(userRepo.findById(userId)).thenReturn(Optional.of(user));
        when(productRepo.findById(dress.getId())).thenReturn(Optional.of(dress));

        assertThatThrownBy(() -> service.createOrder(
            new CheckoutRequest(List.of(new CheckoutItemRequest(dress.getId(), "XXXL", 1)), address), userId))
            .isInstanceOf(IllegalArgumentException.class)
            .hasMessageContaining("Invalid size");
        verify(productRepo, never()).decrementStock(any(UUID.class), anyInt());
        verify(orderRepo, never()).save(any());
    }

    @Test
    @DisplayName("checkout fails when there is not enough stock (no overselling)")
    void rejectsInsufficientStock() {
        when(userRepo.findById(userId)).thenReturn(Optional.of(user));
        when(productRepo.findById(jacket.getId())).thenReturn(Optional.of(jacket));
        when(productRepo.decrementStock(jacket.getId(), 3)).thenReturn(0);

        assertThatThrownBy(() -> service.createOrder(
            new CheckoutRequest(List.of(new CheckoutItemRequest(jacket.getId(), "L", 3)), address), userId))
            .isInstanceOf(IllegalStateException.class)
            .hasMessageContaining("Insufficient stock for: Denim jacket");
        verify(orderRepo, never()).save(any());
    }

    @Test
    @DisplayName("checkout fails for an unknown product")
    void rejectsUnknownProduct() {
        UUID ghost = UUID.randomUUID();
        when(userRepo.findById(userId)).thenReturn(Optional.of(user));
        when(productRepo.findById(ghost)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.createOrder(
            new CheckoutRequest(List.of(new CheckoutItemRequest(ghost, "M", 1)), address), userId))
            .isInstanceOf(NoSuchElementException.class)
            .hasMessageContaining("Product not found");
    }

    @Test
    @DisplayName("checkout fails for an unknown user")
    void rejectsUnknownUser() {
        when(userRepo.findById(userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.createOrder(
            new CheckoutRequest(List.of(new CheckoutItemRequest(dress.getId(), "M", 1)), address), userId))
            .isInstanceOf(NoSuchElementException.class)
            .hasMessageContaining("User not found");
    }

    @Test
    @DisplayName("admin can move an order to a new status (case-insensitive)")
    void updatesStatus() {
        Order order = Order.builder().id(UUID.randomUUID()).status(Order.OrderStatus.PAID).totalAmount(BigDecimal.TEN).build();
        when(orderRepo.findById(order.getId())).thenReturn(Optional.of(order));
        savedOrdersGetAnId();

        OrderDTO dto = service.updateStatus(order.getId(), "shipped");

        assertThat(dto.status()).isEqualTo("SHIPPED");
    }

    @Test
    @DisplayName("Stripe webhook marks the matching order as PAID")
    void confirmsPayment() {
        Order order = Order.builder().id(UUID.randomUUID()).status(Order.OrderStatus.PENDING).stripePaymentIntentId("pi_123").build();
        when(orderRepo.findByStripePaymentIntentId("pi_123")).thenReturn(Optional.of(order));

        service.confirmPayment("pi_123");

        assertThat(order.getStatus()).isEqualTo(Order.OrderStatus.PAID);
        verify(orderRepo).save(order);
    }

    @Test
    @DisplayName("a webhook for an unknown payment changes nothing")
    void ignoresUnknownPayment() {
        when(orderRepo.findByStripePaymentIntentId(eq("pi_unknown"))).thenReturn(Optional.empty());

        service.confirmPayment("pi_unknown");

        verify(orderRepo, never()).save(any());
    }
}
