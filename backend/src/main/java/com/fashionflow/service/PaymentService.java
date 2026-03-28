package com.fashionflow.service;

import com.fashionflow.dto.PaymentIntentResponse;
import com.stripe.Stripe;
import com.stripe.model.Event;
import com.stripe.model.PaymentIntent;
import com.stripe.net.Webhook;
import com.stripe.param.PaymentIntentCreateParams;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentService {

    @Value("${app.stripe.secret-key:}")
    private String stripeSecretKey;

    @Value("${app.stripe.webhook-secret:}")
    private String webhookSecret;

    @Value("${app.stripe.currency:usd}")
    private String currency;

    private final OrderService orderService;

    public PaymentIntentResponse createPaymentIntent(long amountCents) {
        if (stripeSecretKey == null || stripeSecretKey.isBlank()) {
            throw new IllegalStateException(
                "Stripe secret key not configured. Add app.stripe.secret-key to application.yml"
            );
        }

        Stripe.apiKey = stripeSecretKey;
        try {
            PaymentIntentCreateParams params = PaymentIntentCreateParams.builder()
                .setAmount(amountCents)
                .setCurrency(currency)
                .setAutomaticPaymentMethods(
                    PaymentIntentCreateParams.AutomaticPaymentMethods.builder()
                        .setEnabled(true)
                        .build()
                )
                .build();

            PaymentIntent intent = PaymentIntent.create(params);
            log.info("PaymentIntent created: {} for {} cents", intent.getId(), amountCents);

            return new PaymentIntentResponse(
                intent.getClientSecret(),
                intent.getId(),
                intent.getAmount(),
                intent.getCurrency()
            );
        } catch (Exception e) {
            log.error("Stripe PaymentIntent creation failed: {}", e.getMessage());
            throw new RuntimeException("Payment processing failed: " + e.getMessage(), e);
        }
    }

    public void handleWebhook(String payload, String sigHeader) {
        if (webhookSecret == null || webhookSecret.isBlank()) {
            log.warn("Stripe webhook secret not configured — skipping signature validation");
            return;
        }
        try {
            Event event = Webhook.constructEvent(payload, sigHeader, webhookSecret);
            log.info("Stripe webhook: {}", event.getType());
            switch (event.getType()) {
                case "payment_intent.succeeded" -> {
                    var intent = (PaymentIntent) event.getDataObjectDeserializer()
                        .getObject().orElseThrow();
                    orderService.confirmPayment(intent.getId());
                }
                case "payment_intent.payment_failed" ->
                    log.warn("Stripe payment failed: {}", event.getId());
                default -> log.debug("Unhandled Stripe event: {}", event.getType());
            }
        } catch (Exception e) {
            log.error("Webhook error: {}", e.getMessage());
            throw new RuntimeException("Webhook processing failed", e);
        }
    }
}