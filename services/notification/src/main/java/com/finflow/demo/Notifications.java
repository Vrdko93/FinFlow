package com.finflow.demo;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.KafkaHeaders;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
class Notifications {
    final JdbcTemplate db;
    final ObjectMapper json;

    Notifications(JdbcTemplate jdbcTemplate, ObjectMapper objectMapper) {
        db = jdbcTemplate;
        json = objectMapper;
    }

    @KafkaListener(
            topics = {"transfer.failed", "transfer.settled", "transfer.reversed", "fraud.detected"})
    @Transactional(rollbackFor = Exception.class)
    public void notify(String payload, @Header(KafkaHeaders.RECEIVED_TOPIC) String topic)
            throws Exception {
        String id = (String) json.readValue(payload, Map.class).get("id");
        if (db.update(
                        "insert into notifications(transfer_id,topic,payload) values (?,?,?) on conflict do nothing",
                        id,
                        topic,
                        payload)
                == 1) {
            System.out.println("Notification " + topic + " transfer=" + id);
        }
    }
}
