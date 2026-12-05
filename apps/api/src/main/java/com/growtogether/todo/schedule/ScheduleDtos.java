package com.growtogether.todo.schedule;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import com.growtogether.todo.ChildReaction;

public final class ScheduleDtos {
    private ScheduleDtos() {}
    public record Window(@NotNull LocalTime start, @NotNull LocalTime end) {
        @com.fasterxml.jackson.annotation.JsonIgnore
        @AssertTrue public boolean isOrdered() { return start == null || end == null || start.isBefore(end); }
    }
    public record GenerateRequest(@NotNull LocalDate date, @Size(max=1000) String instructions,
            @NotNull @Size(min=1,max=10) List<@NotNull @Valid Window> availableWindows,
            @Min(1) @Max(10) Integer maxCandidates) {
        public int limit() { return maxCandidates == null ? 5 : maxCandidates; }
    }
    public enum GuestAgeBand {
        MONTHS_0_5("0~5"), MONTHS_6_11("6~11"), MONTHS_12_17("12~17"),
        MONTHS_18_23("18~23"), MONTHS_24_35("24~35"), MONTHS_36_47("36~47");

        final String months;
        GuestAgeBand(String months) { this.months = months; }
    }
    public enum GuestSituation {
        PLAY("집 안에서 할 놀이"), QUIET("잠들기 전 차분한 시간"), ROUTINE("정리·준비 습관");

        final String description;
        GuestSituation(String description) { this.description = description; }
    }
    public record GuestPreviewRequest(@NotNull LocalDate date, GuestAgeBand ageBand,
            GuestSituation situation, @NotNull @Valid Window window) {
        @com.fasterxml.jackson.annotation.JsonIgnore
        @AssertTrue public boolean isSupportedWindow() {
            if (window == null || window.start() == null || window.end() == null) return true;
            long minutes = Duration.between(window.start(), window.end()).toMinutes();
            return window.start().equals(window.start().truncatedTo(java.time.temporal.ChronoUnit.MINUTES))
                    && window.end().equals(window.end().truncatedTo(java.time.temporal.ChronoUnit.MINUTES))
                    && minutes >= 5 && minutes <= 20;
        }
    }
    public record Candidate(@NotBlank @Size(max=80) String planName, @Size(max=255) String content,
            @NotNull LocalTime scheduledTime, @NotNull @Min(1) @Max(1440) Integer durationMinutes) {}
    public record Unscheduled(String planName, String content, int durationMinutes) {}
    public record Preview(LocalDate date, List<Candidate> candidates, List<Unscheduled> unscheduled) {}
    public record BatchRequest(@NotNull LocalDate date,
            @NotNull @Size(min=1,max=10) List<@NotNull @Valid Candidate> candidates) {}

    public record Personalization(
            @JsonProperty("prematurity_status") String prematurityStatus,
            LocalDate birthday,
            @JsonProperty("expected_due_date") LocalDate expectedDueDate,
            @JsonProperty("concern_codes") List<String> concernCodes,
            @JsonProperty("available_activity_time") String availableActivityTime,
            @JsonProperty("development_observations") List<Object> observations) {}
    public record Child(@JsonProperty("age_months") Integer ageMonths, Personalization personalization) {}
    public record Existing(@JsonProperty("todo_id") Long todoId,
            @JsonProperty("plan_name") String planName, LocalTime start,
            @JsonProperty("duration_minutes") int durationMinutes) {}
    public record Feedback(@JsonProperty("todo_id") Long todoId,
            @JsonProperty("plan_name") String planName, LocalDate date,
            @JsonProperty("child_reaction") ChildReaction childReaction) {}
    public record WorkerRequest(LocalDate date, String instructions,
            @JsonProperty("available_windows") List<Window> availableWindows,
            @JsonProperty("existing_schedules") List<Existing> existingSchedules,
            @JsonProperty("max_candidates") int maxCandidates,
            @JsonProperty("child_context") Child childContext,
            @JsonProperty("activity_feedback") List<Feedback> activityFeedback,
            @JsonProperty("activity_feedback_truncated") boolean activityFeedbackTruncated) {}
    public record WorkerCandidate(@NotBlank @Size(max=80) @JsonProperty("plan_name") String planName,
            @Size(max=255) String content, @NotNull @JsonProperty("scheduled_date") LocalDate scheduledDate,
            @NotNull @JsonProperty("scheduled_time") LocalTime scheduledTime,
            @NotNull @Min(1) @Max(1440) @JsonProperty("duration_minutes") Integer durationMinutes) {}
    public record WorkerProposal(@NotBlank @Size(max=80) @JsonProperty("plan_name") String planName,
            @Size(max=255) String content,
            @NotNull @Min(1) @Max(1440) @JsonProperty("duration_minutes") Integer durationMinutes) {}
    public record WorkerResponse(@NotNull LocalDate date,
            @NotNull @Size(max=10) List<@NotNull @Valid WorkerCandidate> candidates,
            @NotNull @Size(max=10) List<@NotNull @Valid WorkerProposal> unscheduled) {}
    public record Context(List<Existing> existing, Child child, Integer budget,
            List<Feedback> activityFeedback, boolean activityFeedbackTruncated) {}
}
