package com.growtogether.schedule;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Objects;

import com.growtogether.diary.domain.Diary;

import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "schedule")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Schedule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Nullable only for preserved legacy schedules whose owner cannot be determined.
    @Column(name = "user_id", updatable = false)
    private Long userId;

    @NotBlank
    @Size(max = 80)
    @Column(name = "plan_name", nullable = false, length = 80)
    private String planName;

    @Size(max = 255)
    private String content;

    @NotNull
    @Column(name = "scheduled_date", nullable = false)
    private LocalDate scheduledDate;

    @NotNull
    @Column(name = "scheduled_time", nullable = false)
    private LocalTime scheduledTime;

    @Column(name = "duration_minutes")
    private Integer durationMinutes;

    public void setDurationMinutes(Integer value) { durationMinutes = value; }

    @Column(nullable = false)
    private boolean completed;

    @Column(name = "ai_recommended")
    private Boolean aiRecommended;

    public void markAiRecommended() {
        aiRecommended = true;
    }

    @Enumerated(EnumType.STRING)
    @Column(name = "child_reaction", length = 16)
    private ChildReaction childReaction;

    public void setChildReaction(ChildReaction childReaction) {
        this.childReaction = childReaction;
    }

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "diary_id")
    private Diary diary;

    public Schedule(Long userId, String planName, String content, LocalDate scheduledDate, LocalTime scheduledTime) {
        this.userId = Objects.requireNonNull(userId, "Schedule owner is required");
        this.planName = planName;
        this.content = content;
        this.scheduledDate = scheduledDate;
        this.scheduledTime = scheduledTime;
    }

    public void update(String planName, String content, LocalDate scheduledDate, LocalTime scheduledTime) {
        this.planName = planName;
        this.content = content;
        this.scheduledDate = scheduledDate;
        this.scheduledTime = scheduledTime;
    }

    public void setCompleted(boolean completed) {
        this.completed = completed;
        if (!completed) this.childReaction = null;
    }

    public void setDiary(Diary diary) {
        this.diary = diary;
    }
}
