package com.growtogether.schedule;

import com.growtogether.schedule.dto.ScheduleCompletionRequest;
import com.growtogether.schedule.dto.ScheduleReactionRequest;
import com.growtogether.schedule.dto.ScheduleRequest;
import com.growtogether.schedule.dto.ScheduleResponse;
import com.growtogether.schedule.recommendation.ScheduleBatchService;
import com.growtogether.schedule.recommendation.ScheduleGenerationDtos.BatchRequest;
import com.growtogether.schedule.recommendation.ScheduleGenerationDtos.GenerateRequest;
import com.growtogether.schedule.recommendation.ScheduleGenerationDtos.Preview;
import com.growtogether.schedule.recommendation.ScheduleGenerationService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/schedules")
@RequiredArgsConstructor
public class ScheduleController {
    private final ScheduleService scheduleService;
    private final ScheduleGenerationService generation;
    private final ScheduleBatchService batches;

    @PostMapping
    public ResponseEntity<Map<String, String>> createSchedule(
            @AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ScheduleRequest request) {
        scheduleService.create(Long.valueOf(jwt.getSubject()), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message", "Schedule created Successful"));
    }

    @PostMapping("/generate")
    public Preview generate(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody GenerateRequest request) {
        return generation.generate(Long.valueOf(jwt.getSubject()), request);
    }

    @PostMapping("/batch")
    @ResponseStatus(HttpStatus.CREATED)
    public List<ScheduleResponse> save(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody BatchRequest request) {
        return batches.save(Long.valueOf(jwt.getSubject()), request);
    }

    @GetMapping
    public ResponseEntity<List<ScheduleResponse>> getSchedules(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(scheduleService.getSchedules(Long.valueOf(jwt.getSubject()), date));
    }

    @GetMapping("/month")
    public List<LocalDate> getMonth(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam @DateTimeFormat(pattern = "uuuu-MM") YearMonth month) {
        return scheduleService.getScheduledDates(Long.valueOf(jwt.getSubject()), month);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ScheduleResponse> getSchedule(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return ResponseEntity.ok(scheduleService.getSchedule(Long.valueOf(jwt.getSubject()), id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ScheduleResponse> updateSchedule(
            @AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody ScheduleRequest request) {
        return ResponseEntity.ok(scheduleService.updateSchedule(Long.valueOf(jwt.getSubject()), id, request));
    }

    @PutMapping("/{id}/completion")
    public ResponseEntity<ScheduleResponse> setCompletion(
            @AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
            @RequestBody ScheduleCompletionRequest request) {
        return ResponseEntity.ok(scheduleService.setCompletion(Long.valueOf(jwt.getSubject()), id, request.completed()));
    }

    @PutMapping("/{id}/reaction")
    public ResponseEntity<ScheduleResponse> setReaction(
            @AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
            @RequestBody ScheduleReactionRequest request) {
        return ResponseEntity.ok(scheduleService.setReaction(Long.valueOf(jwt.getSubject()), id, request.childReaction()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSchedule(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        scheduleService.deleteSchedule(Long.valueOf(jwt.getSubject()), id);
        return ResponseEntity.noContent().build();
    }
}
