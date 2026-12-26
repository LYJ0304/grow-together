package com.growtogether.report;

import com.growtogether.common.config.WorkerProperties;
import com.growtogether.report.dto.ReportWorkerRequest;
import com.growtogether.report.dto.ReportWorkerResponse;

import java.net.http.HttpTimeoutException;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.stereotype.Component;
import org.springframework.web.client.*;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.core.JacksonException;
import tools.jackson.core.StreamReadFeature;

@Component
public class ReportWorkerClient {
    private final RestClient client;
    private final ObjectMapper mapper;
    private final String key;
    private final long responseTimeoutNanos;

    @Autowired
    public ReportWorkerClient(@Qualifier("workerRestClient") RestClient client,
            WorkerProperties properties, ObjectMapper mapper) {
        this(client, properties.apiKey(), mapper, Duration.ofSeconds(properties.responseTimeoutSeconds()));
    }

    ReportWorkerClient(RestClient client, String key, ObjectMapper mapper, Duration responseTimeout) {
        this.client = client;
        this.key = key;
        this.mapper = mapper;
        this.responseTimeoutNanos = responseTimeout.toNanos();
    }

    public ReportWorkerResponse generate(ReportWorkerRequest input) {
        if (key.isBlank()) throw failure(HttpStatus.SERVICE_UNAVAILABLE);
        long started = System.nanoTime();
        try {
            return client.post().uri("/internal/v1/reports/weekly/generate")
                    .header("X-API-Key", key).contentType(MediaType.APPLICATION_JSON).body(input)
                    .exchange((request, response) -> {
                        if (!response.getStatusCode().is2xxSuccessful())
                            throw failure(response.getStatusCode().value() == 504 ? HttpStatus.GATEWAY_TIMEOUT : HttpStatus.SERVICE_UNAVAILABLE);
                        var type = response.getHeaders().getContentType();
                        if (type == null || !MediaType.APPLICATION_JSON.isCompatibleWith(type))
                            throw failure(HttpStatus.BAD_GATEWAY);
                        var bytes = response.getBody().readNBytes(32 * 1024 + 1);
                        if (bytes.length > 32 * 1024) throw failure(HttpStatus.BAD_GATEWAY);
                        return mapper.readerFor(ReportWorkerResponse.class)
                                .with(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, DeserializationFeature.FAIL_ON_TRAILING_TOKENS)
                                .with(StreamReadFeature.STRICT_DUPLICATE_DETECTION)
                                .readValue(bytes);
                    });
        } catch (ResourceAccessException ex) {
            Throwable cause = ex;
            while (cause.getCause() != null && !(cause instanceof HttpTimeoutException)) cause = cause.getCause();
            // Streaming-body deadline expiry may be reported as a generic closed-stream IOException.
            throw failure(cause instanceof HttpTimeoutException
                    || System.nanoTime() - started >= responseTimeoutNanos ? HttpStatus.GATEWAY_TIMEOUT : HttpStatus.SERVICE_UNAVAILABLE);
        } catch (org.springframework.http.InvalidMediaTypeException ex) {
            throw failure(HttpStatus.BAD_GATEWAY);
        } catch (JacksonException ex) { throw failure(HttpStatus.BAD_GATEWAY);
        } catch (RestClientException ex) { throw failure(HttpStatus.SERVICE_UNAVAILABLE); }
    }

    private static ResponseStatusException failure(HttpStatus status) {
        return new ResponseStatusException(status, "Report generation unavailable");
    }

}
