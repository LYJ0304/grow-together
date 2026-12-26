package com.growtogether.schedule.recommendation;

import com.growtogether.schedule.Schedule;
import com.growtogether.schedule.ScheduleRepository;
import com.growtogether.schedule.ScheduleService;
import com.growtogether.schedule.dto.ScheduleResponse;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import static com.growtogether.schedule.recommendation.ScheduleGenerationDtos.*;

@Service
@RequiredArgsConstructor
public class ScheduleBatchService {
    private final ScheduleService schedules;
    private final ScheduleRepository repository;
    private final ScheduleContextReader contexts;

    @Transactional
    public List<ScheduleResponse> save(Long userId, BatchRequest request) {
        // All Schedule create/update/delete operations lock this same owner row.
        schedules.lockOwner(userId);
        var current = contexts.read(userId, request.date());
        ScheduleRules.validate(request.candidates(), List.of(), current, null, 10, HttpStatus.CONFLICT);
        var added = request.candidates().stream().map(c -> {
            var schedule = new Schedule(userId, c.planName().trim(), c.content(), request.date(), c.scheduledTime());
            schedule.markAiRecommended();
            schedule.setDurationMinutes(c.durationMinutes());
            return schedule;
        }).toList();
        return repository.saveAllAndFlush(added).stream().map(ScheduleResponse::from)
                .sorted(java.util.Comparator.comparing(ScheduleResponse::scheduledTime)).toList();
    }
}
