package com.growtogether.diary;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.growtogether.diary.domain.Diary;
import com.growtogether.diary.domain.DiaryFile;
import com.growtogether.diary.domain.dto.DiaryRequest;
import com.growtogether.diary.domain.dto.DiaryResponse;
import com.growtogether.schedule.Schedule;
import com.growtogether.schedule.ScheduleRepository;
import java.util.List;
import java.time.LocalDate;
import java.time.YearMonth;
import com.growtogether.diary.domain.dto.DiaryCreateRequest;
import com.growtogether.diary.domain.dto.DiarySummary;
import org.springframework.dao.DataIntegrityViolationException;
import org.hibernate.exception.ConstraintViolationException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DiaryService {
    private final DiaryRepository diaryRepository;
    private final ScheduleRepository scheduleRepository;
    private final com.growtogether.storage.FileService fileService;

    @Transactional
    public DiaryResponse create(Long userId, DiaryCreateRequest request) {
        List<Schedule> schedules = findSchedules(userId, null, request.scheduleIds());
        Diary diary = new Diary(userId, request.diaryDate(), request.content());
        replaceFields(diary, request.fields(), schedules);
        try {
            return response(diaryRepository.saveAndFlush(diary));
        } catch (DataIntegrityViolationException exception) {
            // Only this named constraint means a same-day conflict; do not mask other failures.
            for (Throwable cause = exception; cause != null; cause = cause.getCause()) {
                if (cause instanceof ConstraintViolationException violation
                        && violation.getConstraintName() != null
                        && violation.getConstraintName().toLowerCase(java.util.Locale.ROOT).contains("uq_diary_user_date")) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Diary already exists for this date");
                }
            }
            throw exception;
        }
    }

    public List<DiarySummary> getMonth(Long userId, YearMonth month) {
        return diaryRepository.findByUserIdAndDiaryDateGreaterThanEqualAndDiaryDateLessThanOrderByDiaryDateAsc(
                userId, month.atDay(1), month.plusMonths(1).atDay(1)).stream()
                .map(diary -> new DiarySummary(diary.getId(), diary.getDiaryDate())).toList();
    }

    public DiaryResponse getByDate(Long userId, LocalDate date) {
        return response(diaryRepository.findByUserIdAndDiaryDate(userId, date)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Diary not found")));
    }

    public DiaryResponse getDiary(Long userId, Long id) {
        return response(findDiary(userId, id));
    }

    @Transactional
    public DiaryResponse updateDiary(Long userId, Long id, DiaryRequest request) {
        Diary diary = findDiary(userId, id);
        List<Schedule> schedules = findSchedules(userId, id, request.scheduleIds());
        replaceFields(diary, request, schedules);
        diaryRepository.flush();
        return response(diary);
    }

    @Transactional
    public void deleteDiary(Long userId, Long id) {
        Diary diary = findDiary(userId, id);
        diary.replaceSchedules(List.of());
        diaryRepository.delete(diary);
    }

    private Diary findDiary(Long userId, Long id) {
        return diaryRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Diary not found"));
    }

    private List<Schedule> findSchedules(Long userId, Long diaryId, List<Long> ids) {
        return ids.stream().distinct().sorted().map(id -> {
            Schedule schedule = scheduleRepository.findForDiaryByIdAndUserId(id, userId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Schedule not found"));
            Diary linked = schedule.getDiary();
            if (linked != null) {
                if (!linked.getUserId().equals(userId)) {
                    throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Schedule not found");
                }
                if (!linked.getId().equals(diaryId)) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Schedule already linked to another diary");
                }
            }
            return schedule;
        }).toList();
    }

    private DiaryResponse response(Diary diary) {
        return DiaryResponse.from(diary, file -> file.getStoredFileId() == null
                ? file.getImageUrl() : fileService.diaryImageUrl(diary.getUserId(), file.getStoredFileId()));
    }

    private void replaceFields(Diary diary, DiaryRequest request, List<Schedule> schedules) {
        diary.updateContent(request.content());
        diary.replaceSchedules(schedules);
        diary.getDiaryFiles().clear();
        request.diaryFiles().forEach(file -> {
            if (file.fileId() == null) {
                diary.addDiaryFile(new DiaryFile(file.imageUrl()));
            } else {
                fileService.diaryImageUrl(diary.getUserId(), file.fileId());
                diary.addDiaryFile(new DiaryFile(file.fileId()));
            }
        });
    }
}
