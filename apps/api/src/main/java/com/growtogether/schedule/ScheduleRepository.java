package com.growtogether.schedule;

import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import jakarta.persistence.LockModeType;
import java.util.Optional;

@Repository 
public interface ScheduleRepository extends JpaRepository<Schedule, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.id = :userId")
    Optional<com.growtogether.user.User> lockOwner(Long userId);

    List<Schedule> findByUserIdAndScheduledDateOrderByScheduledTimeAsc(Long userId, LocalDate date);

    List<Schedule> findByUserIdAndScheduledDateGreaterThanEqualAndScheduledDateLessThanOrderByScheduledDateAscScheduledTimeAscIdAsc(
            Long userId, LocalDate start, LocalDate end);

    @Query("""
            select t from Schedule t where t.userId = :userId and t.completed = true
            and t.childReaction is not null and t.scheduledDate >= :start
            and t.scheduledDate < :end
            and (t.scheduledDate < :today or (t.scheduledDate = :today and t.scheduledTime <= :now))
            order by t.scheduledDate desc, t.scheduledTime desc, t.id desc
            """)
    List<Schedule> findActivityFeedback(Long userId, LocalDate start, LocalDate end,
            LocalDate today, java.time.LocalTime now, org.springframework.data.domain.Pageable limit);

    @Query("""
            select distinct t.scheduledDate from Schedule t
            where t.userId = :userId and t.scheduledDate >= :start and t.scheduledDate < :end
            order by t.scheduledDate
            """)
    List<LocalDate> findScheduledDates(Long userId, LocalDate start, LocalDate end);

    Optional<Schedule> findByIdAndUserId(Long id, Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Schedule t where t.id = :id and t.userId = :userId")
    Optional<Schedule> findForDiaryByIdAndUserId(Long id, Long userId);
}
