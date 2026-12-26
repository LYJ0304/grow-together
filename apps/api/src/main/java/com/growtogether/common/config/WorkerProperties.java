package com.growtogether.common.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.worker")
public record WorkerProperties(
    String baseUrl,
    String apiKey,
    int connectTimeoutSeconds,
    int responseTimeoutSeconds
) {}
