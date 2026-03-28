package com.fashionflow.dto;

import jakarta.validation.constraints.NotBlank;

public record ShippingAddressDTO(
    @NotBlank String fullName,
    @NotBlank String street,
    @NotBlank String city,
    @NotBlank String state,
    @NotBlank String zipCode,
    @NotBlank String country
) {}