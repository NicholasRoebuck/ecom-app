package com.nickcoding.spring_boot_website.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;
import org.springframework.stereotype.Component;
import java.util.Collection;
import java.util.function.Supplier;

/** Store administration is granted by Auth0 API permissions, never by email or a local user allowlist. */
@Component
public class OwnerAccess implements AuthorizationManager<RequestAuthorizationContext> {
    public static final String STORE_PERMISSION = "manage:store";
    private final String issuer;
    private final String audience;

    public OwnerAccess(@Value("${spring.security.oauth2.resourceserver.jwt.issuer-uri:}") String issuer,
                       @Value("${auth0.audience:}") String audience) {
        this.issuer = issuer;
        this.audience = audience;
    }

    public boolean isOwner(Authentication authentication) {
        // The resource server validates signature and expiry before this policy runs.
        // Check issuer/audience here too so a permission from another API cannot grant access.
        if (issuer == null || issuer.isBlank() || audience == null || audience.isBlank()
                || !(authentication instanceof JwtAuthenticationToken jwt) || !authentication.isAuthenticated()) return false;
        var token = jwt.getToken();
        if (token.getSubject() == null || token.getSubject().isBlank() || token.getIssuer() == null
                || !issuer.equals(token.getIssuer().toString()) || !token.getAudience().contains(audience)) return false;
        Object permissions = token.getClaims().get("permissions");
        return permissions instanceof Collection<?> values && values.contains(STORE_PERMISSION);
    }

    @Override
    public AuthorizationDecision check(Supplier<Authentication> authentication, RequestAuthorizationContext context) {
        return new AuthorizationDecision(isOwner(authentication.get()));
    }
}
