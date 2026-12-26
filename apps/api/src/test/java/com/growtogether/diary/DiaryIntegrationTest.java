package com.growtogether.diary;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.growtogether.auth.AuthRepository;
import com.growtogether.schedule.Schedule;
import com.growtogether.schedule.ScheduleRepository;
import com.growtogether.user.User;
import com.jayway.jsonpath.JsonPath;
import java.time.LocalDate;
import java.time.LocalTime;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@ActiveProfiles("test")
@SpringBootTest
@AutoConfigureMockMvc
class DiaryIntegrationTest {
    private static final String PATH = "/api/v1/diary";
    private static final String IMAGE = "https://example.com/diary.jpg";

    @Autowired private MockMvc mvc;
    @Autowired private DiaryRepository diaries;
    @Autowired private ScheduleRepository schedules;
    @Autowired private AuthRepository users;
    @Autowired private JdbcTemplate jdbc;
    private Long ownerId;
    private Long otherUserId;

    @BeforeEach
    void setUp() {
        schedules.deleteAll();
        diaries.deleteAll();
        users.deleteAll();
        ownerId = users.save(new User("Owner", "owner@example.com", "unused-test-hash")).getId();
        otherUserId = users.save(new User("Other", "other@example.com", "unused-test-hash")).getId();
    }

    @Test
    void createsAndReadsDiaryWithExistingScheduleAndImage() throws Exception {
        Schedule schedule = saveSchedule();
        long id = createDiary(body("Today", "[" + schedule.getId() + "]", IMAGE));

        perform(get(PATH + "/{id}", id), ownerId)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.content").value("Today"))
                .andExpect(jsonPath("$.schedules.length()").value(1))
                .andExpect(jsonPath("$.schedules[0].id").value(schedule.getId()))
                .andExpect(jsonPath("$.schedules[0].planName").value("Walk"))
                .andExpect(jsonPath("$.diaryFiles.length()").value(1))
                .andExpect(jsonPath("$.diaryFiles[0].imageUrl").value(IMAGE));
        assertThat(diaries.count()).isEqualTo(1);
        assertThat(schedules.count()).isEqualTo(1);
        assertThat(linkedDiary(schedule.getId())).isEqualTo(id);
    }

    @Test
    void replacesContentImagesAndScheduleLinksWithoutDeletingSchedules() throws Exception {
        Schedule previous = saveSchedule();
        Schedule replacement = saveSchedule();
        long id = createDiary(body("Before", "[" + previous.getId() + "]", IMAGE));
        String newImage = "https://example.com/updated.jpg";

        perform(put(PATH + "/{id}", id).contentType(MediaType.APPLICATION_JSON)
                .content(body("After", "[" + replacement.getId() + "]", newImage)), ownerId)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.content").value("After"));

        perform(get(PATH + "/{id}", id), ownerId)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").value("After"))
                .andExpect(jsonPath("$.schedules.length()").value(1))
                .andExpect(jsonPath("$.schedules[0].id").value(replacement.getId()))
                .andExpect(jsonPath("$.diaryFiles.length()").value(1))
                .andExpect(jsonPath("$.diaryFiles[0].imageUrl").value(newImage));
        assertThat(schedules.count()).isEqualTo(2);
        assertThat(linkedDiary(previous.getId())).isNull();
        assertThat(linkedDiary(replacement.getId())).isEqualTo(id);
        assertThat(imageCount()).isEqualTo(1);
    }

    @Test
    void deletesDiaryAndImagesButPreservesSchedule() throws Exception {
        Schedule schedule = saveSchedule();
        long id = createDiary(body("Today", "[" + schedule.getId() + "]", IMAGE));

        perform(delete(PATH + "/{id}", id), ownerId)
                .andExpect(status().isNoContent()).andExpect(content().string(""));

        assertThat(diaries.existsById(id)).isFalse();
        assertThat(imageCount()).isZero();
        assertThat(schedules.existsById(schedule.getId())).isTrue();
        assertThat(linkedDiary(schedule.getId())).isNull();
        perform(get(PATH + "/{id}", id), ownerId).andExpect(status().isNotFound());
    }

    @Test
    void allOperationsRequireAuthentication() throws Exception {
        String request = body("Today", "[]", null);
        mvc.perform(post(PATH).contentType(MediaType.APPLICATION_JSON).content(request))
                .andExpect(status().isUnauthorized());
        mvc.perform(get(PATH + "/1")).andExpect(status().isUnauthorized());
        mvc.perform(put(PATH + "/1").contentType(MediaType.APPLICATION_JSON).content(request))
                .andExpect(status().isUnauthorized());
        mvc.perform(delete(PATH + "/1")).andExpect(status().isUnauthorized());
        assertThat(diaries.count()).isZero();
    }

    @Test
    void anotherUserCannotReadUpdateOrDeleteDiary() throws Exception {
        long id = createDiary(body("Private", "[]", IMAGE));

        perform(get(PATH + "/{id}", id), otherUserId).andExpect(status().isNotFound());
        perform(put(PATH + "/{id}", id).contentType(MediaType.APPLICATION_JSON)
                .content(body("Changed", "[]", null)), otherUserId).andExpect(status().isNotFound());
        perform(delete(PATH + "/{id}", id), otherUserId).andExpect(status().isNotFound());

        perform(get(PATH + "/{id}", id), ownerId)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").value("Private"))
                .andExpect(jsonPath("$.diaryFiles[0].imageUrl").value(IMAGE));
    }

    @Test
    void anotherUserCannotTakeScheduleLinkedToPrivateDiary() throws Exception {
        Schedule schedule = saveSchedule();
        long privateDiaryId = createDiary(body("Private", "[" + schedule.getId() + "]", IMAGE));
        String otherResponse = perform(post(PATH).contentType(MediaType.APPLICATION_JSON)
                .content(body("Other diary", "[]", null)), otherUserId)
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        long otherDiaryId = ((Number) JsonPath.read(otherResponse, "$.id")).longValue();
        String request = body("Take schedule", "[" + schedule.getId() + "]", null);

        perform(post(PATH).contentType(MediaType.APPLICATION_JSON).content(request), otherUserId)
                .andExpect(status().isNotFound());
        perform(put(PATH + "/{id}", otherDiaryId).contentType(MediaType.APPLICATION_JSON)
                .content(request), otherUserId).andExpect(status().isNotFound());

        assertThat(linkedDiary(schedule.getId())).isEqualTo(privateDiaryId);
        assertThat(diaries.count()).isEqualTo(2);
        perform(get(PATH + "/{id}", otherDiaryId), otherUserId)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").value("Other diary"))
                .andExpect(jsonPath("$.schedules").isEmpty());
    }

    @Test
    void anotherUserCannotLinkUnattachedScheduleOnCreateOrUpdate() throws Exception {
        Schedule schedule = schedules.save(new Schedule(otherUserId, "Private", "Memo",
                LocalDate.of(2026, 10, 17), LocalTime.of(9, 0)));
        String request = body("Take schedule", "[" + schedule.getId() + "]", IMAGE);
        perform(post(PATH).contentType(MediaType.APPLICATION_JSON).content(request), ownerId)
                .andExpect(status().isNotFound());
        assertThat(diaries.count()).isZero();
        assertThat(imageCount()).isZero();

        Schedule ownSchedule = saveSchedule();
        long diaryId = createDiary(body("Before", "[" + ownSchedule.getId() + "]", IMAGE));
        perform(put(PATH + "/{id}", diaryId).contentType(MediaType.APPLICATION_JSON)
                .content(body("Take schedule", "[" + ownSchedule.getId() + "," + schedule.getId() + "]", null)), ownerId)
                .andExpect(status().isNotFound());
        assertThat(linkedDiary(schedule.getId())).isNull();
        assertThat(linkedDiary(ownSchedule.getId())).isEqualTo(diaryId);
        perform(get(PATH + "/{id}", diaryId), ownerId)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").value("Before"))
                .andExpect(jsonPath("$.schedules.length()").value(1))
                .andExpect(jsonPath("$.diaryFiles[0].imageUrl").value(IMAGE));
    }

    @Test
    void detachingOrDeletingDiaryDoesNotChangeScheduleOwnership() throws Exception {
        Schedule detached = saveSchedule();
        long diaryId = createDiary(body("Before", "[" + detached.getId() + "]", null));
        perform(put(PATH + "/{id}", diaryId).contentType(MediaType.APPLICATION_JSON)
                .content(body("After", "[]", null)), ownerId).andExpect(status().isOk());
        Schedule linked = saveSchedule();
        perform(put(PATH + "/{id}", diaryId).contentType(MediaType.APPLICATION_JSON)
                .content(body("After", "[" + linked.getId() + "]", null)), ownerId).andExpect(status().isOk());
        perform(delete(PATH + "/{id}", diaryId), ownerId).andExpect(status().isNoContent());

        for (Schedule schedule : new Schedule[] {detached, linked}) {
            assertThat(schedules.findById(schedule.getId()).orElseThrow().getUserId()).isEqualTo(ownerId);
            perform(post(PATH).contentType(MediaType.APPLICATION_JSON)
                    .content(body("Take detached schedule", "[" + schedule.getId() + "]", null)), otherUserId)
                    .andExpect(status().isNotFound());
        }
    }

    @Test
    void missingDiaryReturns404ForReadUpdateAndDelete() throws Exception {
        long missingId = Long.MAX_VALUE;
        perform(get(PATH + "/{id}", missingId), ownerId)
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
        perform(put(PATH + "/{id}", missingId).contentType(MediaType.APPLICATION_JSON)
                .content(body("Today", "[]", null)), ownerId).andExpect(status().isNotFound());
        perform(delete(PATH + "/{id}", missingId), ownerId).andExpect(status().isNotFound());
    }

    @Test
    void accepts1000CharactersAndRejectsLongerContentWithoutChangingDiary() throws Exception {
        String allowed = "a".repeat(1000);
        long id = createDiary(body(allowed, "[]", null));
        String tooLong = body("a".repeat(1001), "[]", null);

        perform(post(PATH).contentType(MediaType.APPLICATION_JSON).content(tooLong), ownerId)
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
        perform(put(PATH + "/{id}", id).contentType(MediaType.APPLICATION_JSON).content(tooLong), ownerId)
                .andExpect(status().isBadRequest());
        perform(get(PATH + "/{id}", id), ownerId)
                .andExpect(status().isOk()).andExpect(jsonPath("$.content").value(allowed));
        assertThat(diaries.count()).isEqualTo(1);
    }

    @Test
    void rejectsMalformedJsonAndInvalidId() throws Exception {
        perform(post(PATH).contentType(MediaType.APPLICATION_JSON).content("{"), ownerId)
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
        perform(get(PATH + "/not-a-number"), ownerId).andExpect(status().isBadRequest());
        assertThat(diaries.count()).isZero();
    }

    @Test
    void rejectsMissingListsInvalidScheduleIdsAndInvalidImages() throws Exception {
        for (String request : new String[] {
                "{\"content\":\"Today\"}",
                "{\"scheduleIds\":null,\"diaryFiles\":[]}",
                "{\"scheduleIds\":[],\"diaryFiles\":null}",
                "{\"scheduleIds\":[null],\"diaryFiles\":[]}",
                "{\"scheduleIds\":[0],\"diaryFiles\":[]}",
                "{\"scheduleIds\":[],\"diaryFiles\":[null]}",
                body("Today", "[]", " "),
                body("Today", "[]", "a".repeat(2049))
        }) {
            perform(post(PATH).contentType(MediaType.APPLICATION_JSON).content(request), ownerId)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
        }
        assertThat(diaries.count()).isZero();
        assertThat(imageCount()).isZero();
    }

    @Test
    void cannotMoveScheduleFromAnotherDiaryEvenForSameOwner() throws Exception {
        Schedule schedule = saveSchedule();
        long id = createDiary(body("First", "[" + schedule.getId() + "]", null));
        perform(post(PATH).contentType(MediaType.APPLICATION_JSON)
                .content(body("Second", "[" + schedule.getId() + "]", null)), ownerId)
                .andExpect(status().isConflict());
        assertThat(diaries.count()).isEqualTo(1);
        assertThat(linkedDiary(schedule.getId())).isEqualTo(id);
    }

    @Test
    void missingScheduleDoesNotPartiallyCreateDiaryOrLinkValidSchedule() throws Exception {
        Schedule schedule = saveSchedule();
        perform(post(PATH).contentType(MediaType.APPLICATION_JSON)
                .content(body("Today", "[" + schedule.getId() + "," + Long.MAX_VALUE + "]", IMAGE)), ownerId)
                .andExpect(status().isNotFound());

        assertThat(diaries.count()).isZero();
        assertThat(imageCount()).isZero();
        assertThat(linkedDiary(schedule.getId())).isNull();
    }

    @Test
    void missingScheduleDuringUpdatePreservesExistingContentImagesAndLinks() throws Exception {
        Schedule schedule = saveSchedule();
        long id = createDiary(body("Before", "[" + schedule.getId() + "]", IMAGE));

        perform(put(PATH + "/{id}", id).contentType(MediaType.APPLICATION_JSON)
                .content(body("After", "[" + Long.MAX_VALUE + "]", null)), ownerId)
                .andExpect(status().isNotFound());

        perform(get(PATH + "/{id}", id), ownerId)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").value("Before"))
                .andExpect(jsonPath("$.schedules[0].id").value(schedule.getId()))
                .andExpect(jsonPath("$.diaryFiles[0].imageUrl").value(IMAGE));
        assertThat(linkedDiary(schedule.getId())).isEqualTo(id);
        assertThat(imageCount()).isEqualTo(1);
    }

    private ResultActions perform(MockHttpServletRequestBuilder request, Long userId) throws Exception {
        return mvc.perform(request.with(jwt().jwt(token -> token.subject(userId.toString()))));
    }

    private long createDiary(String request) throws Exception {
        String response = perform(post(PATH).contentType(MediaType.APPLICATION_JSON).content(request), ownerId)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(response, "$.id")).longValue();
    }

    private Schedule saveSchedule() {
        return schedules.save(new Schedule(ownerId, "Walk", "Memo", LocalDate.of(2026, 10, 17), LocalTime.of(9, 0)));
    }

    private Long linkedDiary(Long scheduleId) {
        return jdbc.queryForObject("SELECT diary_id FROM schedule WHERE id = ?", Long.class, scheduleId);
    }

    private long imageCount() {
        return jdbc.queryForObject("SELECT COUNT(*) FROM diary_file", Long.class);
    }

    private static String body(String content, String scheduleIds, String imageUrl) {
        String files = imageUrl == null ? "[]" : "[{\"imageUrl\":\"" + imageUrl + "\"}]";
        return """
                {"diaryDate":"2026-11-10","content":"%s","scheduleIds":%s,"diaryFiles":%s}
                """.formatted(content, scheduleIds, files);
    }
}
