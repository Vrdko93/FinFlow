package com.finflow.demo;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Map;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
class SecurityConfig {
    static final String ISSUER = "http://localhost:8080/realms/finflow";
    static final String JWKS = "http://keycloak:8080/realms/finflow/protocol/openid-connect/certs";

    JwtDecoder decoder(String audience) {
        var decoder = NimbusJwtDecoder.withJwkSetUri(JWKS).build();
        OAuth2TokenValidator<Jwt> aud =
                jwt ->
                        jwt.getAudience().contains(audience)
                                ? OAuth2TokenValidatorResult.success()
                                : OAuth2TokenValidatorResult.failure(
                                        new OAuth2Error("invalid_token", "Wrong audience", null));
        decoder.setJwtValidator(
                new DelegatingOAuth2TokenValidator<>(
                        JwtValidators.createDefaultWithIssuer(ISSUER), aud));
        return decoder;
    }

    void configure(HttpSecurity http, String audience) throws Exception {
        http.csrf(c -> c.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .oauth2ResourceServer(
                        o ->
                                o.jwt(
                                        j ->
                                                j.decoder(decoder(audience))
                                                        .jwtAuthenticationConverter(
                                                                token -> {
                                                                    var authorities =
                                                                            new ArrayList<
                                                                                    SimpleGrantedAuthority>();
                                                                    Map<String, Object> access =
                                                                            token.getClaimAsMap(
                                                                                    "resource_access");
                                                                    if (access != null
                                                                            && access.get(audience)
                                                                                    instanceof
                                                                                    Map<?, ?> client
                                                                            && client.get("roles")
                                                                                    instanceof
                                                                                    Collection<?>
                                                                                                    roles) {
                                                                        for (Object role : roles) {
                                                                            if (role
                                                                                    instanceof
                                                                                    String r) {
                                                                                authorities.add(
                                                                                        new SimpleGrantedAuthority(
                                                                                                r));
                                                                            }
                                                                        }
                                                                    }
                                                                    return new JwtAuthenticationToken(
                                                                            token, authorities);
                                                                })));
    }

    @Bean
    @Order(1)
    SecurityFilterChain internal(HttpSecurity http) throws Exception {
        http.securityMatcher("/internal/**");
        configure(http, "financial-core-internal");
        return http.authorizeHttpRequests(
                        a ->
                                a.requestMatchers(
                                                HttpMethod.POST,
                                                "/internal/execute",
                                                "/internal/resolve")
                                        .hasAuthority("funds:execute")
                                        .anyRequest()
                                        .denyAll())
                .build();
    }

    @Bean
    @Order(2)
    SecurityFilterChain publicApi(HttpSecurity http) throws Exception {
        configure(http, "finflow-api");
        return http.authorizeHttpRequests(
                        a ->
                                a.requestMatchers("/actuator/health")
                                        .permitAll()
                                        .requestMatchers(
                                                HttpMethod.GET, "/api/accounts", "/api/accounts/**")
                                        .hasAuthority("accounts:read")
                                        .anyRequest()
                                        .denyAll())
                .build();
    }
}
