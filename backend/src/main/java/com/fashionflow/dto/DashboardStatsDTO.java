package com.fashionflow.dto;

import java.math.BigDecimal;

public record DashboardStatsDTO(
    BigDecimal totalRevenue,
    double     revenueGrowth,
    long       totalOrders,
    double     ordersGrowth,
    long       totalProducts,
    long       totalUsers,
    long       pendingOrders,
    long       lowStockCount
) {}