package com.growtogether.common.config;

import org.springframework.stereotype.Component;

@Component
public class WorkerTimeoutPolicy {
    private static final int MODEL_TIMEOUT_SECONDS = 30;
    private static final int MOBILE_TIMEOUT_SECONDS = 45;

    public void validate(WorkerProperties properties) {
        int connectSeconds = properties.connectTimeoutSeconds();
        int responseSeconds = properties.responseTimeoutSeconds();
        if (connectSeconds < 1 || responseSeconds <= MODEL_TIMEOUT_SECONDS
                || (long) connectSeconds + responseSeconds >= MOBILE_TIMEOUT_SECONDS) {
            throw new IllegalArgumentException("Worker timeouts must fit between model 30s and mobile 45s deadlines");
        }
    }
}
