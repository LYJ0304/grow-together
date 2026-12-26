package com.growtogether.schedule;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import com.growtogether.common.config.SecurityConfig;
import com.growtogether.schedule.recommendation.ScheduleBatchService;
import com.growtogether.schedule.recommendation.ScheduleGenerationDtos.BatchRequest;
import com.growtogether.schedule.recommendation.ScheduleGenerationDtos.Candidate;
import com.growtogether.schedule.recommendation.ScheduleGenerationDtos.GenerateRequest;
import com.growtogether.schedule.recommendation.ScheduleGenerationDtos.Preview;
import com.growtogether.schedule.recommendation.ScheduleGenerationDtos.Window;
import com.growtogether.schedule.recommendation.ScheduleGenerationService;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import static org.mockito.Mockito.*;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(ScheduleController.class)
@Import(SecurityConfig.class)
class ScheduleControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean ScheduleService scheduleService;
    @MockitoBean ScheduleGenerationService generation;
    @MockitoBean ScheduleBatchService batch;
    @MockitoBean JwtDecoder decoder;

    @Test
    void oldTodoRouteIsUnavailable() throws Exception {
        mvc.perform(get("/api/v1/todos").with(jwt())).andExpect(status().isNotFound());
        verifyNoInteractions(scheduleService, generation, batch);
    }

    @Test
    void generatesPreviewAndCreatesConfirmedScheduleForCaller() throws Exception {
        var date = LocalDate.of(2026, 11, 10);
        var window = new Window(LocalTime.of(9, 0), LocalTime.of(10, 0));
        var candidate = new Candidate("Read", null, LocalTime.of(9, 0), 10);
        var generateRequest = new GenerateRequest(date, null, List.of(window), null);
        when(generation.generate(7L, generateRequest)).thenReturn(new Preview(date, List.of(candidate), List.of()));

        mvc.perform(post("/api/v1/schedules/generate").with(jwt().jwt(token -> token.subject("7")))
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"date":"2026-11-10","availableWindows":[{"start":"09:00","end":"10:00"}]}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.candidates[0].planName").value("Read"));
        verifyNoInteractions(batch);

        mvc.perform(post("/api/v1/schedules/batch").with(jwt().jwt(token -> token.subject("7")))
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"date":"2026-11-10","candidates":[{"planName":"Read","scheduledTime":"09:00","durationMinutes":10}]}
                                """))
                .andExpect(status().isCreated());
        verify(batch).save(7L, new BatchRequest(date, List.of(candidate)));
    }

    @Test void requiresAuthentication() throws Exception {
        mvc.perform(post("/api/v1/schedules/generate").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(generation,batch);
    }
    @Test void rejectsInvalidWindowsAndCandidates() throws Exception {
        for (String content : new String[]{
            "{\"date\":\"2026-11-10\",\"availableWindows\":[]}",
            "{\"date\":\"2026-11-10\",\"availableWindows\":[{\"start\":\"10:00\",\"end\":\"09:00\"}]}",
            "{\"date\":\"invalid\",\"availableWindows\":[{\"start\":\"09:00\",\"end\":\"10:00\"}]}"
        }) mvc.perform(post("/api/v1/schedules/generate").with(jwt().jwt(j->j.subject("1")))
                .contentType(MediaType.APPLICATION_JSON).content(content)).andExpect(status().isBadRequest());
        mvc.perform(post("/api/v1/schedules/batch").with(jwt().jwt(j->j.subject("1")))
                .contentType(MediaType.APPLICATION_JSON).content("{\"date\":\"2026-11-10\",\"candidates\":[{\"planName\":\"read\",\"scheduledTime\":\"09:00\",\"durationMinutes\":0}]}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(generation,batch);
    }
    @Test void rejectsEmptyGenerationAndBatchWithoutCallingWorker() throws Exception {
        for (String operation : new String[]{"generate", "batch"}) {
            mvc.perform(post("/api/v1/schedules/" + operation)
                    .with(jwt().jwt(j -> j.subject("1")))
                    .contentType(MediaType.APPLICATION_JSON).content("{}"))
                    .andExpect(status().isBadRequest());
        }
    }
}
