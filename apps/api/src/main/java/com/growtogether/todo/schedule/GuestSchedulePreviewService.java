package com.growtogether.todo.schedule;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayDeque;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import static com.growtogether.todo.schedule.ScheduleDtos.*;

@Service
@RequiredArgsConstructor
public class GuestSchedulePreviewService {
    private static final int MAX_CONCURRENT = 2;
    private static final int MAX_CALLS_PER_MINUTE = 12;
    private static final int MAX_CACHED = 128;
    private static final Duration CACHE_TTL = Duration.ofMinutes(2);

    private final ScheduleGenerationService generation;
    private final Clock clock;
    private final ArrayDeque<Instant> calls = new ArrayDeque<>();
    private final Set<GuestPreviewRequest> running = new HashSet<>();
    private final LinkedHashMap<GuestPreviewRequest, CachedPreview> cache = new LinkedHashMap<>();

    public Preview preview(GuestPreviewRequest request) {
        var today = LocalDate.now(clock.withZone(ZoneOffset.UTC));
        if (request.date().isBefore(today.minusDays(1)) || request.date().isAfter(today.plusDays(1))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "오늘 날짜로 다시 시도해 주세요.");
        }
        var cached = reserve(request);
        if (cached != null) return cached.preview();

        try {
            int minutes = (int) Duration.between(request.window().start(), request.window().end()).toMinutes();
            var instruction = "보호자와 함께 할 수 있는 안전하고 부담 없는 활동 1개를 "
                    + minutes + "분 안에 하도록 제안해 주세요. 활동 방법은 content에 짧게 적어 주세요.";
            if (request.ageBand() != null) {
                instruction += " 아이는 " + request.ageBand().months + "개월 구간으로, 구간 전체에 적합해야 합니다.";
            } else {
                instruction += " 연령이 확인되지 않았으므로 특정 발달 능력이나 준비물이 필요한 활동은 피해주세요.";
            }
            if (request.situation() != null) instruction += " 상황: " + request.situation().description + ".";
            var input = new GenerateRequest(request.date(), instruction, List.of(request.window()), 1);
            var result = generation.generate(input, new Context(List.of(), null, minutes, List.of(), false));
            remember(request, result);
            return result;
        } finally {
            synchronized (this) {
                running.remove(request);
            }
        }
    }

    private synchronized CachedPreview reserve(GuestPreviewRequest request) {
        var now = clock.instant();
        cache.values().removeIf(value -> !value.expiresAt().isAfter(now));
        var cached = cache.get(request);
        if (cached != null) return cached;
        var cutoff = now.minusSeconds(60);
        while (!calls.isEmpty() && !calls.getFirst().isAfter(cutoff)) calls.removeFirst();
        if (calls.size() >= MAX_CALLS_PER_MINUTE || running.size() >= MAX_CONCURRENT || !running.add(request)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "잠시 후 다시 추천을 요청해 주세요.");
        }
        calls.addLast(now);
        return null;
    }

    private synchronized void remember(GuestPreviewRequest request, Preview result) {
        if (cache.size() >= MAX_CACHED) cache.pollFirstEntry();
        cache.put(request, new CachedPreview(result, clock.instant().plus(CACHE_TTL)));
    }

    private record CachedPreview(Preview preview, Instant expiresAt) {}
}
