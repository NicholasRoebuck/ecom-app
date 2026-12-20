package com.nickcoding.spring_boot_website.config;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import java.util.List;
import java.util.Map;
import static org.junit.jupiter.api.Assertions.*;

class OwnerAccessTest {
    final OwnerAccess policy = new OwnerAccess("https://owner.example.test/", "store-api");
    JwtAuthenticationToken token(String issuer, String audience, String subject, Map<String,Object> claims) {
        var builder=Jwt.withTokenValue("test").header("alg","RS256").issuer(issuer).subject(subject).audience(List.of(audience));
        claims.forEach(builder::claim);
        return new JwtAuthenticationToken(builder.build(),List.of());
    }
    @Test void acceptsAnyAuthenticatedUserWithTheExactApiPermission() {
        for(String subject:List.of("owner-subject","another-admin"))
            assertTrue(policy.isOwner(token("https://owner.example.test/","store-api",subject,Map.of("permissions",List.of("manage:store")))));
    }
    @Test void rejectsMissingMalformedOrDifferentPermissionEvenWithAnAdminRole() {
        for(Object permissions:List.of("manage:store",List.of("manage:Store"),List.of("read:store"),Map.of("manage:store",true),List.of()))
            assertFalse(policy.isOwner(token("https://owner.example.test/","store-api","owner-subject",Map.of("permissions",permissions,"roles",List.of("Admin"),"scope","manage:store"))));
        assertFalse(policy.isOwner(token("https://owner.example.test/","store-api","owner-subject",Map.of("email","test@email.com","roles",List.of("Admin")))));
    }
    @Test void rejectsOtherIssuersAudiencesAndEmptySubjects() {
        var permission=Map.<String,Object>of("permissions",List.of("manage:store"));
        assertFalse(policy.isOwner(token("https://different.example.test/","store-api","admin",permission)));
        assertFalse(policy.isOwner(token("https://owner.example.test/","other-api","admin",permission)));
        assertFalse(policy.isOwner(token("https://owner.example.test/","store-api"," ",permission)));
        assertFalse(policy.isOwner(null));
        assertFalse(policy.isOwner(UsernamePasswordAuthenticationToken.authenticated("admin",null,List.of())));
    }
    @Test void incompleteConfigurationDeniesAccess() {
        var token=token("https://owner.example.test/","store-api","admin",Map.of("permissions",List.of("manage:store")));
        assertFalse(new OwnerAccess("","store-api").isOwner(token));
        assertFalse(new OwnerAccess("https://owner.example.test/","").isOwner(token));
    }
}
