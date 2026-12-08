package com.finflow.demo;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
class Screening {
    final JdbcTemplate db;
    final Outbox out;
    final ObjectMapper json;
    final BigDecimal threshold;

    Screening(
            JdbcTemplate jdbcTemplate,
            Outbox outbox,
            ObjectMapper objectMapper,
            @Value("${FRAUD_THRESHOLD:5000}") BigDecimal fraudThreshold) {
        db = jdbcTemplate;
        out = outbox;
        json = objectMapper;
        threshold = fraudThreshold;
    }

    @KafkaListener(topics = "transfer.completed")
    @Transactional(rollbackFor = Exception.class)
    public void screen(String payload) throws Exception {
        Map message = json.readValue(payload, Map.class);
        String id = (String) message.get("id");
        BigDecimal amount = new BigDecimal(message.get("amount").toString());
        boolean suspicious = amount.compareTo(threshold) >= 0;
        String decision = suspicious ? "REVERSE" : "CLEAR";
        if (db.update(
                        "insert into cases values (?,?,?) on conflict do nothing",
                        id,
                        decision,
                        amount)
                == 1) {
            out.add(
                    id + "-decision",
                    suspicious ? "fraud.detected" : "fraud.cleared",
                    Map.of("id", id, "decision", decision));
        }
    }
}
