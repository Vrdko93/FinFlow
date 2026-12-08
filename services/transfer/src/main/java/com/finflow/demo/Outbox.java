package com.finflow.demo;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
class Outbox {
    final JdbcTemplate db;
    final KafkaTemplate<String, String> kafka;
    final ObjectMapper json;

    Outbox(
            JdbcTemplate jdbcTemplate,
            KafkaTemplate<String, String> kafkaTemplate,
            ObjectMapper objectMapper) {
        db = jdbcTemplate;
        kafka = kafkaTemplate;
        json = objectMapper;
    }

    void add(String id, String topic, Map<String, ?> payload) {
        try {
            db.update(
                    "insert into outbox(id,topic,payload) values (?,?,?) on conflict do nothing",
                    id,
                    topic,
                    json.writeValueAsString(payload));
        } catch (Exception exception) {
            throw new IllegalStateException(exception);
        }
    }

    @Scheduled(fixedDelay = 500)
    @Transactional(rollbackFor = Exception.class)
    public void publish() throws Exception {
        for (var row :
                db.queryForList(
                        "select * from outbox where not sent order by id limit 20 for update skip locked")) {
            // Wait for broker acknowledgement before marking the event sent.
            kafka.send(
                            (String) row.get("topic"),
                            (String) row.get("id"),
                            (String) row.get("payload"))
                    .get(10, TimeUnit.SECONDS);
            db.update("update outbox set sent=true where id=?", row.get("id"));
        }
    }
}
