package com.growtogether.schedule.dto;

import com.growtogether.schedule.Schedule;
import com.growtogether.schedule.ChildReaction;
import java.time.LocalDate;
import java.time.LocalTime;

public record ScheduleResponse(
    Long id,
    String planName,
    String content,
    LocalDate scheduledDate,
    LocalTime scheduledTime,
    boolean completed,
    Integer durationMinutes,
    ChildReaction childReaction,
    @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL) Boolean aiRecommended
) {
    public static ScheduleResponse from(Schedule schedule) {
        return new ScheduleResponse(schedule.getId(), schedule.getPlanName(), schedule.getContent(),
                schedule.getScheduledDate(), schedule.getScheduledTime(), schedule.isCompleted(), schedule.getDurationMinutes(), schedule.getChildReaction(), schedule.getAiRecommended());
    }
}
