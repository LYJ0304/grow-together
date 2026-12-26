package com.growtogether.report.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record ReportWorkerSources(
    List<ReportWorkerSchedule> schedules,
    List<ReportWorkerDiary> diaries,
    @JsonProperty("schedules_truncated") boolean schedulesTruncated
) {}
