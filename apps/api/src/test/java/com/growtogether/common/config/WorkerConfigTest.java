package com.growtogether.common.config;

import static org.assertj.core.api.Assertions.assertThat;

import com.growtogether.chat.ChatWorkerClient;
import com.growtogether.report.ReportWorkerClient;
import com.growtogether.schedule.recommendation.ScheduleGenerationWorkerClient;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class WorkerConfigTest {
    private final ApplicationContextRunner context = new ApplicationContextRunner()
            .withInitializer(new ConfigDataApplicationContextInitializer())
            .withUserConfiguration(WorkerConfig.class, WorkerTimeoutPolicy.class,
                    ChatWorkerClient.class, ScheduleGenerationWorkerClient.class, ReportWorkerClient.class)
            .withBean(ObjectMapper.class, () -> JsonMapper.builder().build());

    @Test
    void bindsWorkerTimeoutsFromApplicationYaml() {
        context.withPropertyValues("WORKER_BASE_URL=http://worker", "AI_WORKER_API_KEY=test-key",
                "WORKER_CONNECT_TIMEOUT_SECONDS=3", "WORKER_RESPONSE_TIMEOUT_SECONDS=35")
                .run(application -> {
                    assertThat(application).hasNotFailed();
                    assertThat(application).hasSingleBean(RestClient.class);
                    var properties = application.getBean(WorkerProperties.class);
                    assertThat(properties).isEqualTo(new WorkerProperties("http://worker", "test-key", 3, 35));
                });
    }

    @Test
    void rejectsInvalidTimeoutsAtStartup() {
        assertRejected(0, 35);
        assertRejected(1, 30);
        assertRejected(10, 35);
    }

    private void assertRejected(int connect, int response) {
        context.withPropertyValues("app.worker.connect-timeout-seconds=" + connect,
                "app.worker.response-timeout-seconds=" + response)
                .run(application -> assertThat(application.getStartupFailure())
                        .hasRootCauseInstanceOf(IllegalArgumentException.class)
                        .hasRootCauseMessage("Worker timeouts must fit between model 30s and mobile 45s deadlines"));
    }
}
