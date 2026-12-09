package com.nickcoding.spring_boot_website.config;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.accept.ContentNegotiationStrategy;
import org.springframework.web.accept.HeaderContentNegotiationStrategy;

@Configuration
@org.springframework.context.annotation.Profile("!render-smoke")
public class SecurityConfiguration {

    @Value("${spring.security.oauth2.resourceserver.jwt.issuer-uri}")
    private String issuer;

    @Value("${auth0.audience}")
    private String audience;

    @Bean
    protected SecurityFilterChain filterChain(HttpSecurity http, JwtDecoder decoder, OwnerAccess ownerAccess) throws Exception {

        // Explicit public routes: generated repository writes and future API endpoints deny by default.
        String[] catalog = {"/api", "/api/products", "/api/products/**", "/api/nav/categories/**",
                "/api/product-category", "/api/product-category/**", "/api/countries", "/api/countries/**",
                "/api/states", "/api/states/**", "/api/preview-health"};
        http.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS));
        http.authorizeHttpRequests(requests ->
                        requests
                                .requestMatchers("/api/orders", "/api/orders/**", "/api/customers", "/api/customers/**", "/api/addresses", "/api/addresses/**", "/api/orderItems", "/api/orderItems/**", "/api/order-items", "/api/order-items/**")
                                .denyAll()
                                .requestMatchers("/api/admin", "/api/admin/**")
                                .access(ownerAccess)
                                .requestMatchers("/api/me/**")
                                .authenticated()
                                .requestMatchers(HttpMethod.GET, catalog).permitAll()
                                .requestMatchers(HttpMethod.HEAD, catalog).permitAll()
                                .requestMatchers(HttpMethod.POST, "/api/checkout/quote", "/api/checkout/review",
                                        "/api/checkout/resume", "/api/checkout/cancel", "/api/checkout/details",
                                        "/api/checkout/payment-intent", "/api/checkout/purchase", "/api/checkout/webhook").permitAll()
                                .requestMatchers("/api", "/api/**").denyAll()
                                .anyRequest().permitAll())
                .oauth2ResourceServer(oauth2ResourceServer ->
                        oauth2ResourceServer.jwt(jwt -> jwt.decoder(decoder)));

        http.cors(Customizer.withDefaults());

        http.setSharedObject(ContentNegotiationStrategy.class, new HeaderContentNegotiationStrategy());

        http.exceptionHandling(exceptionHandling ->
                exceptionHandling.authenticationEntryPoint((request, response, authException) -> {
                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    response.setContentType("application/json");
                    response.getWriter().write("{\"error\":\"unauthorized\",\"message\":\"Authentication is required.\"}");
                }).accessDeniedHandler((request, response, exception) -> {
                    response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                    response.setContentType("application/json");
                    response.getWriter().write("{\"error\":\"forbidden\",\"message\":\"Access denied.\"}");
                }));

        // Authentication is a bearer token supplied explicitly, never a browser session cookie.
        http.csrf(AbstractHttpConfigurer::disable);
        http.headers(headers -> headers
                .referrerPolicy(policy -> policy.policy(org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy.NO_REFERRER))
                .contentSecurityPolicy(policy -> policy.policyDirectives("base-uri 'self'; object-src 'none'; frame-ancestors 'none'")));

        return http.build();
    }

    @Bean
    public JwtDecoder jwtDecoder() {
        NimbusJwtDecoder jwtDecoder = (NimbusJwtDecoder) JwtDecoders.fromIssuerLocation(issuer);

        OAuth2TokenValidator<Jwt> audienceValidator = new AudienceValidator(audience);
        OAuth2TokenValidator<Jwt> withIssuer = JwtValidators.createDefaultWithIssuer(issuer);
        OAuth2TokenValidator<Jwt> withAudience = new DelegatingOAuth2TokenValidator<>(withIssuer, audienceValidator);

        jwtDecoder.setJwtValidator(withAudience);
        return jwtDecoder;
    }

}