package com.fashionflow.dto;

public record GoogleLoginRequest(
    String idToken
) implements java.io.Serializable {}