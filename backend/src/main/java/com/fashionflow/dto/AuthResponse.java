package com.fashionflow.dto;

public record AuthResponse(
    String accessToken,
    String refreshToken,
    UserDTO user
) {}