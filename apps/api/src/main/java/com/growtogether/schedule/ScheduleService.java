package com.growtogether.schedule;

import org.springframework.stereotype.Service;

import com.growtogether.schedule.dto.ScheduleRequest;
import com.growtogether.schedule.dto.ScheduleResponse;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;

import java.util.List;
import java.time.LocalDate;
import java.time.YearMonth;

@Service
@RequiredArgsConstructor
public class ScheduleService {
    private final ScheduleRepository scheduleRepository;

    @Transactional
    public void create(Long userId, ScheduleRequest request) {
        lockOwner(userId);
        validateDuration(request.scheduledTime(), request.durationMinutes());
        scheduleRepository.save(request.toEntity(userId));
    }

    public List<ScheduleResponse> getSchedules(Long userId, LocalDate date) {
        return scheduleRepository.findByUserIdAndScheduledDateOrderByScheduledTimeAsc(userId, date)
                .stream().map(ScheduleResponse::from).toList();
    }

    public List<LocalDate> getScheduledDates(Long userId, YearMonth month) {
        return scheduleRepository.findScheduledDates(userId, month.atDay(1), month.plusMonths(1).atDay(1));
    }

    public ScheduleResponse getSchedule(Long userId, Long id) {
        return ScheduleResponse.from(findSchedule(userId, id));
    }

    @Transactional
    public ScheduleResponse updateSchedule(Long userId, Long id, ScheduleRequest request) {
        lockOwner(userId);
        Schedule schedule = findSchedule(userId, id);
        Integer duration = request.durationMinutes() == null ? schedule.getDurationMinutes() : request.durationMinutes();
        validateDuration(request.scheduledTime(), duration);
        schedule.setDurationMinutes(duration);
        schedule.update(request.planName(), request.content(), request.scheduledDate(), request.scheduledTime());
        return ScheduleResponse.from(schedule);
    }

    @Transactional
    public ScheduleResponse setCompletion(Long userId, Long id, boolean completed) {
        lockOwner(userId);
        Schedule schedule = findSchedule(userId, id);
        schedule.setCompleted(completed);
        return ScheduleResponse.from(schedule);
    }

    @Transactional
    public ScheduleResponse setReaction(Long userId, Long id, ChildReaction reaction) {
        // Same owner lock as completion/update: serialize state checks with writes.
        lockOwner(userId);
        Schedule schedule = findSchedule(userId, id);
        if (!schedule.isCompleted()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "완료된 일정에만 반응을 기록할 수 있어요.");
        }
        schedule.setChildReaction(reaction);
        return ScheduleResponse.from(schedule);
    }

    @Transactional
    public void deleteSchedule(Long userId, Long id) {
        lockOwner(userId);
        scheduleRepository.delete(findSchedule(userId, id));
    }

    public void lockOwner(Long userId) {
        scheduleRepository.lockOwner(userId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    public static void validateDuration(java.time.LocalTime start, Integer minutes) {
        if (minutes != null && (minutes < 1 || minutes > 1440 ||
                start.toNanoOfDay() + minutes * 60_000_000_000L > 86_400_000_000_000L))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "일정은 같은 날짜 안에 끝나야 해요.");
    }

    private Schedule findSchedule(Long userId, Long id) {
        return scheduleRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Schedule not found"));
    }
}
