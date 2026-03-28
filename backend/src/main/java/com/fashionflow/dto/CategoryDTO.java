package com.fashionflow.dto;
import java.io.Serializable;
import java.util.UUID;

public record CategoryDTO(
    UUID id, 
    String name, 
    String description
)implements Serializable {}