package com.growtogether.report;

import static org.assertj.core.api.Assertions.*;
import com.growtogether.schedule.*;
import com.growtogether.diary.*;
import com.growtogether.diary.domain.Diary;
import java.time.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;
import jakarta.persistence.EntityManager;

@DataJpaTest
@ActiveProfiles("test")
class WeeklyReportRepositoryTest {
    @Autowired ScheduleRepository schedules;
    @Autowired DiaryRepository diaries;
    @Autowired EntityManager em;
    @Test void rangeOrderingOwnershipAndActualLinksSurviveFlushAndClear() {
        var start=LocalDate.of(2026,11,9);
        var late=schedules.save(new Schedule(1L,"late",null,start.plusDays(6),LocalTime.NOON));
        var first=schedules.save(new Schedule(1L,"first",null,start,LocalTime.NOON));
        var same=schedules.save(new Schedule(1L,"same",null,start,LocalTime.NOON));
        schedules.save(new Schedule(2L,"private",null,start,LocalTime.NOON));
        schedules.save(new Schedule(1L,"end",null,start.plusDays(7),LocalTime.NOON));
        schedules.save(new Schedule(1L,"before",null,start.minusDays(1),LocalTime.NOON));
        diaries.save(new Diary(1L,"undated legacy"));
        var diary=diaries.save(new Diary(1L,start,"실제 연결"));diary.replaceSchedules(java.util.List.of(first));
        em.flush();em.clear();
        assertThat(schedules.findByUserIdAndScheduledDateGreaterThanEqualAndScheduledDateLessThanOrderByScheduledDateAscScheduledTimeAscIdAsc(1L,start,start.plusDays(7)))
                .extracting(Schedule::getId).containsExactly(first.getId(),same.getId(),late.getId());
        var dated=diaries.findByUserIdAndDiaryDateGreaterThanEqualAndDiaryDateLessThanOrderByDiaryDateAsc(1L,start,start.plusDays(7));
        assertThat(dated).hasSize(1);assertThat(dated.getFirst().getSchedules()).extracting(Schedule::getId).containsExactly(first.getId());
    }
}
