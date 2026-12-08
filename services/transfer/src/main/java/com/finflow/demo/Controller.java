package com.finflow.demo;

import java.math.BigDecimal;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
class Controller {
    final JdbcTemplate db;

    Controller(JdbcTemplate jdbcTemplate) {
        db = jdbcTemplate;
    }

    record Request(String sender, String receiver, BigDecimal amount) {}

    @PostMapping("/api/transfers")
    @ResponseStatus(HttpStatus.ACCEPTED)
    Object create(
            @AuthenticationPrincipal Jwt jwt,
            @RequestHeader("Idempotency-Key") String key,
            @RequestBody Request request) {
        if (request.sender() == null
                || request.receiver() == null
                || request.amount() == null
                || request.amount().signum() <= 0
                || request.amount().scale() > 2
                || request.amount().precision() > 17
                || key.isBlank()
                || key.length() > 128) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        String id = UUID.randomUUID().toString();
        db.update(
                "insert into transfers values (?,?,?,?,?,?, 'PENDING') on conflict(actor,request_key) do nothing",
                id,
                jwt.getSubject(),
                key,
                request.sender(),
                request.receiver(),
                request.amount());
        var row =
                db.queryForMap(
                        "select * from transfers where actor=? and request_key=?",
                        jwt.getSubject(),
                        key);
        if (!request.sender().equals(row.get("sender"))
                || !request.receiver().equals(row.get("receiver"))
                || request.amount().compareTo((BigDecimal) row.get("amount")) != 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
        return row;
    }

    @GetMapping("/api/transfers/{id}")
    Object get(@AuthenticationPrincipal Jwt jwt, @PathVariable String id) {
        var rows =
                db.queryForList(
                        "select * from transfers where id=? and actor=?", id, jwt.getSubject());
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return rows.getFirst();
    }
}
