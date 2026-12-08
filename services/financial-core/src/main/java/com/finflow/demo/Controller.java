package com.finflow.demo;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
class Controller {
    final JdbcTemplate db;

    Controller(JdbcTemplate db) {
        this.db = db;
    }

    boolean audit(Jwt jwt) {
        var access = jwt.getClaimAsMap("realm_access");
        return access != null
                && access.get("roles") instanceof Collection<?> roles
                && roles.contains("AUDITOR");
    }

    @GetMapping("/api/accounts")
    Object accounts(@AuthenticationPrincipal Jwt jwt) {
        return audit(jwt)
                ? db.queryForList("select * from accounts order by id")
                : db.queryForList("select * from accounts where owner_id=?", jwt.getSubject());
    }

    @GetMapping("/api/accounts/{id}/ledger")
    Object ledger(@AuthenticationPrincipal Jwt jwt, @PathVariable String id) {
        if (!audit(jwt)
                && db.queryForList(
                                "select id from accounts where id=? and owner_id=?",
                                id,
                                jwt.getSubject())
                        .isEmpty()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        return db.queryForList("select * from ledger where account=? order by movement", id);
    }

    @PostMapping("/internal/execute")
    @Transactional
    public Map<String, Object> execute(@RequestBody Map<String, String> request) {
        String id = request.get("id");
        String sender = request.get("sender");
        String receiver = request.get("receiver");
        String actor = request.get("actor");
        BigDecimal amount = new BigDecimal(request.get("amount"));
        // Serialize retries for the same transfer ID.
        db.queryForList("select pg_advisory_xact_lock(hashtext(?))", id);
        var existingMovements = db.queryForList("select * from movements where id=?", id);
        if (!existingMovements.isEmpty()) {
            return Map.of("state", existingMovements.getFirst().get("state"));
        }
        if (sender.equals(receiver) || amount.signum() <= 0 || amount.scale() > 2) {
            return Map.of("state", "FAILED");
        }
        var rows =
                db.queryForList(
                        "select * from accounts where id in (?,?) order by id for update",
                        sender,
                        receiver);
        if (rows.size() != 2) {
            return Map.of("state", "FAILED");
        }
        var from =
                rows.stream()
                        .filter(account -> sender.equals(account.get("id")))
                        .findFirst()
                        .orElseThrow();
        var to =
                rows.stream()
                        .filter(account -> receiver.equals(account.get("id")))
                        .findFirst()
                        .orElseThrow();
        if (!actor.equals(from.get("owner_id"))
                || !from.get("currency").equals(to.get("currency"))
                || ((BigDecimal) from.get("balance"))
                                .subtract((BigDecimal) from.get("reserved"))
                                .compareTo(amount)
                        < 0) {
            return Map.of("state", "FAILED");
        }
        db.update("update accounts set balance=balance-? where id=?", amount, sender);
        // Reserve the incoming funds until fraud screening completes.
        db.update(
                "update accounts set balance=balance+?,reserved=reserved+? where id=?",
                amount,
                amount,
                receiver);
        db.update(
                "insert into movements values (?,?,?,?,?, 'HELD')",
                id,
                sender,
                receiver,
                amount,
                actor);
        entries(id, sender, receiver, amount);
        return Map.of("state", "HELD");
    }

    void entries(String id, String sender, String receiver, BigDecimal amount) {
        db.update(
                "insert into ledger values (?,?,?),(?,?,?)",
                id,
                sender,
                amount.negate(),
                id,
                receiver,
                amount);
    }

    @PostMapping("/internal/resolve")
    @Transactional
    public Map<String, Object> resolve(@RequestBody Map<String, String> request) {
        String id = request.get("id");
        var movement = db.queryForMap("select * from movements where id=? for update", id);
        String state = (String) movement.get("state");
        if (!state.equals("HELD")) {
            return Map.of("state", state);
        }
        String sender = (String) movement.get("sender");
        String receiver = (String) movement.get("receiver");
        BigDecimal amount = (BigDecimal) movement.get("amount");
        db.queryForList(
                "select id from accounts where id in (?,?) order by id for update",
                sender,
                receiver);
        boolean reverse = "REVERSE".equals(request.get("decision"));
        if (reverse) {
            db.update(
                    "update accounts set balance=balance-?,reserved=reserved-? where id=?",
                    amount,
                    amount,
                    receiver);
            db.update("update accounts set balance=balance+? where id=?", amount, sender);
            entries(id + "-reversal", receiver, sender, amount);
        } else {
            db.update("update accounts set reserved=reserved-? where id=?", amount, receiver);
        }
        state = reverse ? "REVERSED" : "COMPLETED";
        db.update("update movements set state=? where id=?", state, id);
        return Map.of("state", state);
    }
}
