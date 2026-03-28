package com.fashionflow.controller;

import com.fashionflow.dto.DashboardStatsDTO;
import com.fashionflow.dto.UserDTO;
import com.fashionflow.entity.Order;
import com.fashionflow.entity.User;
import com.fashionflow.repository.OrderRepository;
import com.fashionflow.repository.ProductRepository;
import com.fashionflow.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.transaction.annotation.Transactional;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {
    private final UserRepository userRepo;
    private final OrderRepository orderRepo;
    private final ProductRepository productRepo;

    @GetMapping("/stats")
    public ResponseEntity<DashboardStatsDTO> getStats() {
        LocalDateTime lastMonth = LocalDateTime.now().minusMonths(1);
        LocalDateTime twoMonths = LocalDateTime.now().minusMonths(2);
        BigDecimal thisMonthRevenue = orderRepo.sumRevenueAfter(lastMonth).orElse(BigDecimal.ZERO);
        BigDecimal lastMonthRevenue = orderRepo.sumRevenueAfter(twoMonths).orElse(BigDecimal.ONE);
        double revenueGrowth = lastMonthRevenue.compareTo(BigDecimal.ZERO) == 0 ? 0 :
            thisMonthRevenue.subtract(lastMonthRevenue)
                .divide(lastMonthRevenue, 4, java.math.RoundingMode.HALF_UP)
                .multiply(BigDecimal.valueOf(100))
                .doubleValue();

        return ResponseEntity.ok(new DashboardStatsDTO(
            thisMonthRevenue,
            Math.round(revenueGrowth * 10.0) / 10.0,
            orderRepo.count(),
            0,
            productRepo.count(),
            userRepo.count(),
            orderRepo.countByStatus(Order.OrderStatus.PENDING),
            productRepo.countByStockQuantityLessThan(5)
        ));
    }

    @GetMapping("/orders/recent")
    public ResponseEntity<List<Map<String, Object>>> getRecentOrders() {
        List<Map<String, Object>> orders = orderRepo.findTop10ByOrderByCreatedAtDesc()
            .stream().map(o -> Map.<String, Object>of( // <-- The fix is added right here
                "id",           o.getId().toString(),
                "customerName", o.getUser().getFirstName() + " " + o.getUser().getLastName(),
                "totalAmount",  o.getTotalAmount(),
                "status",       o.getStatus().name(),
                "createdAt",    o.getCreatedAt().toString()
            )).toList();
        return ResponseEntity.ok(orders);
    }

    @GetMapping("/users")
    public ResponseEntity<List<UserDTO>> getUsers() {
        return ResponseEntity.ok(userRepo.findAll().stream().map(UserDTO::from).toList());
    }

    @PatchMapping("/users/{id}/role")
    public ResponseEntity<UserDTO> updateUserRole(
        @PathVariable UUID id,
        @RequestBody Map<String, String> body
    ) {
        User user = userRepo.findById(id).orElseThrow();
        user.setRole(User.UserRole.valueOf(body.get("role").toUpperCase()));
        return ResponseEntity.ok(UserDTO.from(userRepo.save(user)));
    }

 @DeleteMapping("/users/{id}")
@Transactional // <-- IMPORTANT: Keeps the database safe if something fails halfway through
public ResponseEntity<?> deleteUser(@PathVariable UUID id) {
    try {
        if (!userRepo.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        
        // 1. Find all orders attached to this user
        List<Order> userOrders = orderRepo.findByUserId(id);
        
        // 2. Unlink the user to anonymize the order (Keep financial records intact!)
        for (Order order : userOrders) {
            order.setUser(null); 
            orderRepo.save(order);
        }
        
        // 3. Now the user has no hard database links, safe to delete!
        userRepo.deleteById(id);
        
        return ResponseEntity.noContent().build(); // Success (204)
        
    } catch (Exception e) {
        System.err.println("Error deleting user: " + e.getMessage());
        return ResponseEntity.internalServerError().build();
    }
}
}