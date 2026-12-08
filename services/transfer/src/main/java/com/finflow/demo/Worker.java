package com.finflow.demo;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;

@Component
class Worker {
    final JdbcTemplate db;
    final Outbox out;
    final RestClient http;
    final String secret;
    final ObjectMapper json;

    Worker(
            JdbcTemplate jdbcTemplate,
            Outbox outbox,
            @Value("${TRANSFER_CLIENT_SECRET}") String clientSecret,
            ObjectMapper objectMapper) {
        db = jdbcTemplate;
        out = outbox;
        secret = clientSecret;
        json = objectMapper;
        var requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(5000);
        requestFactory.setReadTimeout(5000);
        http = RestClient.builder().requestFactory(requestFactory).build();
    }

    Map call(String path, Map<String, String> body) {
        // Authenticate as this service, not as the initiating customer.
        var form = new LinkedMultiValueMap<String, String>();
        form.add("grant_type", "client_credentials");
        var token =
                http.post()
                        .uri("http://keycloak:8080/realms/finflow/protocol/openid-connect/token")
                        .headers(h -> h.setBasicAuth("transfer-service", secret))
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .body(form)
                        .retrieve()
                        .body(Map.class);
        return http.post()
                .uri("http://financial-core:8083/internal/" + path)
                .headers(h -> h.setBearerAuth((String) token.get("access_token")))
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(Map.class);
    }

    @Scheduled(fixedDelay = 500)
    @Transactional(rollbackFor = Exception.class)
    public void process() {
        // Lock one pending transfer so concurrent workers cannot claim it twice.
        var rows =
                db.queryForList(
                        "select * from transfers where state='PENDING' order by id limit 1 for update skip locked");
        for (var row : rows) {
            String id = (String) row.get("id");
            var body = new HashMap<String, String>();
            for (String field : List.of("id", "sender", "receiver", "actor", "amount")) {
                body.put(field, row.get(field).toString());
            }
            String state = (String) call("execute", body).get("state");
            String next = state.equals("FAILED") ? "FAILED" : "SCREENING";
            db.update("update transfers set state=? where id=?", next, id);
            body.put("state", next);
            out.add(
                    id + "-initial",
                    state.equals("FAILED") ? "transfer.failed" : "transfer.completed",
                    body);
        }
    }

    @KafkaListener(topics = {"fraud.cleared", "fraud.detected"})
    @Transactional(rollbackFor = Exception.class)
    public void decision(String payload) throws Exception {
        Map message = json.readValue(payload, Map.class);
        String id = (String) message.get("id");
        var row = db.queryForMap("select * from transfers where id=? for update", id);
        if (!"SCREENING".equals(row.get("state"))) {
            return;
        }
        String state =
                (String)
                        call(
                                        "resolve",
                                        Map.of(
                                                "id",
                                                id,
                                                "decision",
                                                (String) message.get("decision")))
                                .get("state");
        db.update("update transfers set state=? where id=?", state, id);
        var event = new HashMap<String, Object>(row);
        event.put("state", state);
        out.add(
                id + "-final",
                state.equals("REVERSED") ? "transfer.reversed" : "transfer.settled",
                event);
    }
}
