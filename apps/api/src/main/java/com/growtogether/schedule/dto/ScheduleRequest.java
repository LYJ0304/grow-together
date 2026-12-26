package com.growtogether.schedule.dto;

import com.growtogether.schedule.Schedule;
import java.time.LocalDate;
import java.time.LocalTime;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ScheduleRequest(
    @NotBlank 
    @Size(max = 80)
    String planName,
    @Size(max = 255)
    String content,
    @NotNull 
    LocalDate scheduledDate,
    @NotNull 
    LocalTime scheduledTime,
    @jakarta.validation.constraints.Min(1) @jakarta.validation.constraints.Max(1440)
    Integer durationMinutes
) {
    public ScheduleRequest(String name, String content, LocalDate date, LocalTime time) {
        this(name, content, date, time, null);
    }
    public Schedule toEntity(Long userId) {
        Schedule schedule = new Schedule(userId, planName, content, scheduledDate, scheduledTime);
        schedule.setDurationMinutes(durationMinutes);
        return schedule;
    }
}
