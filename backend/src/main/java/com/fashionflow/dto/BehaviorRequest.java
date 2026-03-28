package com.fashionflow.dto;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record BehaviorRequest(
    @NotNull UUID productId
) {}