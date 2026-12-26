package com.growtogether.common.exception;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.growtogether.auth.AuthRepository;
import com.growtogether.diary.DiaryRepository;
import com.growtogether.user.User;
import com.growtogether.schedule.Schedule;
import com.growtogether.schedule.ScheduleRepository;
import java.time.LocalDate;
import java.time.LocalTime;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@ActiveProfiles("test")
@SpringBootTest(properties = {
        "spring.datasource.driver-class-name=org.postgresql.Driver",
        "spring.flyway.enabled=true",
        "spring.jpa.hibernate.ddl-auto=validate"
})
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class ScheduleApiTest {
    private static final LocalDate DATE = LocalDate.of(2026, 10, 10);
    @Autowired private ScheduleRepository repository;
    @Autowired private AuthRepository users;
    @Autowired private DiaryRepository diaries;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mvc;
    private Long ownerId;
    private Long otherUserId;
    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
    }

    @BeforeEach
    void setUp() {
        repository.deleteAll();
        diaries.deleteAll();
        users.deleteAll();
        ownerId = users.save(new User("Owner", "owner@example.com", "unused-test-hash")).getId();
        otherUserId = users.save(new User("Other", "other@example.com", "unused-test-hash")).getId();
    }

    @Test
    void listsOnlySelectedDateInTimeOrderAndReturnsEmptyArray() throws Exception {
        save("Late", DATE, "17:00");
        save("Other date", DATE.plusDays(1), "07:00");
        save("Early", DATE, "09:00");
        repository.save(new Schedule(otherUserId, "Private", "Memo", DATE, LocalTime.of(8, 0)));
        perform(get("/api/v1/schedules").param("date", DATE.toString()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].planName").value("Early"))
                .andExpect(jsonPath("$[1].planName").value("Late"));
        perform(get("/api/v1/schedules").param("date", DATE.plusDays(2).toString()))
                .andExpect(status().isOk()).andExpect(content().json("[]"));
    }

    @Test
    void readsSingleScheduleAndRejectsInvalidParameters() throws Exception {
        Schedule schedule = save("Walk", DATE, "09:00");
        perform(get("/api/v1/schedules/{id}", schedule.getId()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(schedule.getId()))
                .andExpect(jsonPath("$.planName").value("Walk"));
        perform(get("/api/v1/schedules")).andExpect(status().isBadRequest());
        perform(get("/api/v1/schedules").param("date", "abc")).andExpect(status().isBadRequest());
        perform(get("/api/v1/schedules/abc")).andExpect(status().isBadRequest());
    }

    @Test
    void updatesAllFieldsAndCommitsWithoutExplicitSave() throws Exception {
        Schedule schedule = save("Before", DATE, "09:00");
        perform(put("/api/v1/schedules/{id}", schedule.getId()).contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"planName":"After","content":null,"scheduledDate":"2026-10-11","scheduledTime":"14:30"}
                        """))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(schedule.getId()))
                .andExpect(jsonPath("$.planName").value("After"));
        Schedule updated = repository.findById(schedule.getId()).orElseThrow();
        assertThat(updated.getUserId()).isEqualTo(ownerId);
        assertThat(updated.getPlanName()).isEqualTo("After");
        assertThat(updated.getContent()).isNull();
        assertThat(updated.getScheduledDate()).isEqualTo(DATE.plusDays(1));
        assertThat(updated.getScheduledTime()).isEqualTo(LocalTime.of(14, 30));
    }

    @Test
    void rejectsInvalidUpdateWithoutChangingSavedData() throws Exception {
        Schedule schedule = save("Before", DATE, "09:00");
        perform(put("/api/v1/schedules/{id}", schedule.getId()).contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"planName":" ","scheduledDate":"2026-10-11","scheduledTime":"14:30"}
                        """))
                .andExpect(status().isBadRequest());
        assertThat(repository.findById(schedule.getId()).orElseThrow().getPlanName()).isEqualTo("Before");
    }

    @Test
    void deletesScheduleAndReturns404ForMissingReadUpdateAndDelete() throws Exception {
        Schedule schedule = save("Walk", DATE, "09:00");
        perform(delete("/api/v1/schedules/{id}", schedule.getId()))
                .andExpect(status().isNoContent()).andExpect(content().string(""));
        assertThat(repository.findById(schedule.getId())).isEmpty();
        perform(get("/api/v1/schedules/{id}", schedule.getId()))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
        perform(put("/api/v1/schedules/{id}", schedule.getId()).contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"planName":"Walk","scheduledDate":"2026-10-10","scheduledTime":"09:00"}
                        """))
                .andExpect(status().isNotFound());
        perform(delete("/api/v1/schedules/{id}", schedule.getId())).andExpect(status().isNotFound());
    }

    @Test
    void createsScheduleForAuthenticatedUserEvenIfBodyClaimsAnotherOwner() throws Exception {
        perform(post("/api/v1/schedules").contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"userId":%d,"planName":"Walk","scheduledDate":"2026-10-10","scheduledTime":"09:00"}
                        """.formatted(otherUserId)))
                .andExpect(status().isCreated());
        assertThat(repository.findAll()).singleElement().satisfies(schedule -> {
            assertThat(schedule.getUserId()).isEqualTo(ownerId);
            assertThat(schedule.getPlanName()).isEqualTo("Walk");
        });
    }

    @Test
    void anotherUserCannotReadUpdateOrDeleteSchedule() throws Exception {
        Schedule schedule = repository.save(new Schedule(otherUserId, "Private", "Memo", DATE, LocalTime.of(9, 0)));
        assertInaccessible(schedule.getId());
        mvc.perform(post("/api/v1/diary").with(jwt().jwt(token -> token.subject(otherUserId.toString())))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"diaryDate":"2026-10-10","content":"Private diary","scheduleIds":[%d],"diaryFiles":[]}
                        """.formatted(schedule.getId())))
                .andExpect(status().isCreated());
        assertInaccessible(schedule.getId());
        Schedule unchanged = repository.findById(schedule.getId()).orElseThrow();
        assertThat(unchanged.getUserId()).isEqualTo(otherUserId);
        assertThat(unchanged.getPlanName()).isEqualTo("Private");
    }

    @Test
    void ownerlessLegacyScheduleIsPreservedButInaccessible() throws Exception {
        Long id = jdbc.queryForObject("""
                INSERT INTO schedule (plan_name, scheduled_date, scheduled_time)
                VALUES ('Legacy', '2026-10-10', '09:00') RETURNING id
                """, Long.class);
        assertInaccessible(id);
        perform(get("/api/v1/schedules").param("date", DATE.toString()))
                .andExpect(status().isOk()).andExpect(content().json("[]"));
        perform(post("/api/v1/diary").contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"diaryDate":"2026-10-10","content":"Claim legacy","scheduleIds":[%d],"diaryFiles":[]}
                        """.formatted(id)))
                .andExpect(status().isNotFound());
        assertThat(repository.findById(id)).isPresent();
        assertThat(repository.findById(id).orElseThrow().getUserId()).isNull();
    }

    @Test
    void allOperationsRequireAuthentication() throws Exception {
        Schedule schedule = save("Private", DATE, "09:00");
        mvc.perform(post("/api/v1/schedules").contentType(MediaType.APPLICATION_JSON).content(validBody()))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/schedules").param("date", DATE.toString()))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/schedules/{id}", schedule.getId())).andExpect(status().isUnauthorized());
        mvc.perform(put("/api/v1/schedules/{id}", schedule.getId())
                .contentType(MediaType.APPLICATION_JSON).content(validBody()))
                .andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/v1/schedules/{id}", schedule.getId())).andExpect(status().isUnauthorized());
        assertThat(repository.count()).isEqualTo(1);
        assertThat(repository.findById(schedule.getId()).orElseThrow().getPlanName()).isEqualTo("Private");
    }

    @Test
    void completionPersistsIsIdempotentAndSurvivesEditing() throws Exception {
        Schedule schedule = save("Walk", DATE, "09:00");
        perform(get("/api/v1/schedules/{id}", schedule.getId()))
                .andExpect(jsonPath("$.completed").value(false));
        for (int i = 0; i < 2; i++) {
            perform(put("/api/v1/schedules/{id}/completion", schedule.getId())
                    .contentType(MediaType.APPLICATION_JSON).content("{\"completed\":true}"))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.completed").value(true));
        }
        perform(put("/api/v1/schedules/{id}", schedule.getId())
                .contentType(MediaType.APPLICATION_JSON).content(validBody()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.completed").value(true));
        perform(get("/api/v1/schedules").param("date", DATE.toString()))
                .andExpect(jsonPath("$[0].completed").value(true));
        perform(put("/api/v1/schedules/{id}/completion", schedule.getId())
                .contentType(MediaType.APPLICATION_JSON).content("{\"completed\":false}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.completed").value(false));
        perform(get("/api/v1/schedules/{id}", schedule.getId()))
                .andExpect(jsonPath("$.completed").value(false));
    }

    @Test
    void completionRejectsInvalidInputAndProtectsOwnership() throws Exception {
        Schedule schedule = save("Walk", DATE, "09:00");
        for (String body : new String[]{"{}", "{\"completed\":null}", "{\"completed\":\"true\"}",
                "{\"completed\":1}", "{\"completed\":[]}"}) {
            perform(put("/api/v1/schedules/{id}/completion", schedule.getId())
                    .contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isBadRequest());
        }
        mvc.perform(put("/api/v1/schedules/{id}/completion", schedule.getId())
                .contentType(MediaType.APPLICATION_JSON).content("{\"completed\":true}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(put("/api/v1/schedules/{id}/completion", schedule.getId())
                .with(jwt().jwt(token -> token.subject(otherUserId.toString())))
                .contentType(MediaType.APPLICATION_JSON).content("{\"completed\":true}"))
                .andExpect(status().isNotFound());
        perform(put("/api/v1/schedules/{id}/completion", Long.MAX_VALUE)
                .contentType(MediaType.APPLICATION_JSON).content("{\"completed\":true}"))
                .andExpect(status().isNotFound());
        perform(get("/api/v1/schedules/{id}", schedule.getId()))
                .andExpect(jsonPath("$.completed").value(false));
    }

    private void assertInaccessible(Long id) throws Exception {
        perform(get("/api/v1/schedules/{id}", id)).andExpect(status().isNotFound());
        perform(put("/api/v1/schedules/{id}", id).contentType(MediaType.APPLICATION_JSON).content(validBody()))
                .andExpect(status().isNotFound());
        perform(delete("/api/v1/schedules/{id}", id)).andExpect(status().isNotFound());
    }

    private ResultActions perform(MockHttpServletRequestBuilder request) throws Exception {
        return mvc.perform(request.with(jwt().jwt(token -> token.subject(ownerId.toString()))));
    }

    private static String validBody() {
        return """
                {"planName":"Changed","scheduledDate":"2026-10-10","scheduledTime":"09:00"}
                """;
    }

    private Schedule save(String name, LocalDate date, String time) {
        return repository.save(new Schedule(ownerId, name, "Memo", date, LocalTime.parse(time)));
    }
}
