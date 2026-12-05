package com.growtogether.todo.schedule;

import static com.growtogether.todo.schedule.ScheduleDtos.*;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class GuestSchedulePreviewServiceTest {
    private final LocalDate date = LocalDate.of(2026, 12, 5);
    private final ScheduleGenerationService generation = mock(ScheduleGenerationService.class);
    private final Clock clock = mock(Clock.class);
    private final GuestSchedulePreviewService service = new GuestSchedulePreviewService(generation, clock);
    private final Preview result = new Preview(date,
            List.of(new Candidate("그림책 보기", "그림을 가리키며 읽어요.", LocalTime.of(9, 0), 5)), List.of());

    @Test void forwardsOnlyGuestContextAndCachesIdenticalSuccessfulRequests() {
        at("2026-12-05T09:00:00Z");
        when(generation.generate(any(GenerateRequest.class), any(Context.class))).thenReturn(result);
        var window = new Window(LocalTime.of(9, 0), LocalTime.of(9, 10));
        var request = new GuestPreviewRequest(date, GuestAgeBand.MONTHS_24_35, GuestSituation.PLAY, window);
        assertThat(service.preview(request)).isEqualTo(result);
        assertThat(service.preview(request)).isEqualTo(result);

        var input = ArgumentCaptor.forClass(GenerateRequest.class);
        verify(generation).generate(input.capture(), eq(new Context(List.of(), null, 10, List.of(), false)));
        assertThat(input.getValue().instructions()).contains("24~35개월", "집 안에서 할 놀이");
        assertThat(input.getValue().availableWindows()).containsExactly(window);
        assertThat(input.getValue().limit()).isEqualTo(1);

        at("2026-12-05T09:02:01Z");
        service.preview(request);
        verify(generation, times(2)).generate(any(GenerateRequest.class), any(Context.class));
    }

    @Test void boundsPaidCallsAndRejectsDatesOutsideTheGuestWindow() {
        at("2026-12-05T09:00:00Z");
        when(generation.generate(any(GenerateRequest.class), any(Context.class))).thenReturn(result);
        for (int i = 0; i < 12; i++) service.preview(request(date, i));

        assertThatThrownBy(() -> service.preview(request(date, 12)))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS));
        assertThatThrownBy(() -> service.preview(request(date.plusDays(2), 0)))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));

        at("2026-12-05T09:01:01Z");
        service.preview(request(date, 12));
        verify(generation, times(13)).generate(any(GenerateRequest.class), any(Context.class));
    }

    private void at(String now) {
        var fixed = Clock.fixed(Instant.parse(now), ZoneOffset.UTC);
        when(clock.withZone(ZoneOffset.UTC)).thenReturn(fixed);
        when(clock.instant()).thenReturn(fixed.instant());
    }

    private GuestPreviewRequest request(LocalDate day, int minute) {
        var start = LocalTime.of(9, minute);
        return new GuestPreviewRequest(day, null, null, new Window(start, start.plusMinutes(10)));
    }
}
