package com.fashionflow.dto;

import com.fashionflow.entity.User;
import java.util.UUID;

public record UserDTO(
    UUID   id,
    String email,
    String firstName,
    String lastName,
    String role
) {
    public static UserDTO from(User u) {
        return new UserDTO(u.getId(), u.getEmail(), u.getFirstName(), u.getLastName(), u.getRole().name());
    }
}