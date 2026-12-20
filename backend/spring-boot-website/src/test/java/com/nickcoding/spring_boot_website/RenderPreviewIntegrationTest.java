package com.nickcoding.spring_boot_website;
import com.nickcoding.spring_boot_website.config.RenderPreviewConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.MockMvc;
import javax.sql.DataSource;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
@SpringBootTest(properties={"spring.datasource.url=jdbc:mysql://invalid.example/never-connect", "checkout.reconciliation.enabled=false", "spring.security.oauth2.resourceserver.jwt.issuer-uri=https://owner.example.test/", "auth0.audience=store-api"})
@ActiveProfiles("render-preview")
@AutoConfigureMockMvc
class RenderPreviewIntegrationTest {
 @Autowired MockMvc http;
 @Autowired DataSource source;
 @MockitoBean JwtDecoder decoder;
 @Test void disposableCatalogIncludesProductsAndAddressChoices() throws Exception {
  try(var connection=source.getConnection()) { assertTrue(connection.getMetaData().getURL().startsWith("jdbc:h2:mem:")); }
  http.perform(get("/api/products?size=48")).andExpect(status().isOk()).andExpect(jsonPath("$.page.totalElements").value(20));
  http.perform(get("/api/countries")).andExpect(status().isOk()).andExpect(jsonPath("$._embedded.countries[0].code").value("US"));
  http.perform(get("/api/states/search/findByCountryCode?code=US&size=60")).andExpect(status().isOk()).andExpect(jsonPath("$._embedded.states.length()").value(51));
 }
 @Test void protectsAdministrationAndDisablesUnconfiguredPayments() throws Exception {
  http.perform(get("/api/admin/products")).andExpect(status().isUnauthorized());
  http.perform(post("/api/checkout/review").contentType("application/json").content("{}")).andExpect(status().isServiceUnavailable());
  http.perform(get("/api/preview-health")).andExpect(status().isOk()).andExpect(jsonPath("$.dataResetsOnRestart").value(true));
 }
 @Test void supportsDirectStorefrontLinks() throws Exception {
  http.perform(get("/products/1")).andExpect(status().isOk()).andExpect(forwardedUrl("/index.html"));
  http.perform(get("/calendar")).andExpect(status().isOk()).andExpect(forwardedUrl("/index.html"));
 }
 @Test void onlyPermissionBearingUsersCanManagePreview() throws Exception {
  var jwt=org.springframework.security.oauth2.jwt.Jwt.withTokenValue("owner").header("alg","RS256")
   .issuer("https://owner.example.test/").subject("owner-Subject").audience(java.util.List.of("store-api")).claim("permissions",java.util.List.of("manage:store")).build();
  org.mockito.Mockito.when(decoder.decode("owner")).thenReturn(jwt);
  http.perform(get("/api/admin/products").header("Authorization","Bearer owner")).andExpect(status().isOk());
  var customer=org.springframework.security.oauth2.jwt.Jwt.withTokenValue("customer").header("alg","RS256")
   .issuer("https://owner.example.test/").subject("customer").audience(java.util.List.of("store-api")).build();
  org.mockito.Mockito.when(decoder.decode("customer")).thenReturn(customer);
  http.perform(get("/api/admin/products").header("Authorization","Bearer customer")).andExpect(status().isForbidden());
 }
 @Test void refusesLivePaymentKeys() {
  assertThrows(IllegalStateException.class,()->RenderPreviewConfiguration.requireTestKey("sk_live_example"));
  assertThrows(IllegalStateException.class,()->RenderPreviewConfiguration.requireTestKey(""));
  assertDoesNotThrow(()->RenderPreviewConfiguration.requireTestKey("sk_test_example"));
 }

 @Test void hearingProductsAreInformationalAndCannotBeQuotedForPurchase() throws Exception {
  var response=http.perform(get("/api/products/1")).andExpect(status().isOk())
   .andExpect(jsonPath("$.purchasable").value(false)).andExpect(jsonPath("$.departmentId").value(1))
   .andExpect(jsonPath("$.categoryId").value(3)).andExpect(jsonPath("$.variants[0].unitPrice").isEmpty()).andReturn();
  long variantId=new com.fasterxml.jackson.databind.ObjectMapper().readTree(response.getResponse().getContentAsString()).path("variants").get(0).path("id").asLong();
  http.perform(post("/api/checkout/quote").contentType("application/json").content("{\"items\":[{\"variantId\":"+variantId+",\"quantity\":1}]}"))
   .andExpect(status().isOk()).andExpect(jsonPath("$.available").value(false)).andExpect(jsonPath("$.items[0].unitPrice").isEmpty());
 }
 @Test void hearingListingsAndNavigationRemainAvailableWhileVisionIsShoppable() throws Exception {
  http.perform(get("/api/products/category/1?includeDescendants=true"))
   .andExpect(status().isOk()).andExpect(jsonPath("$.page.totalElements").value(4))
   .andExpect(jsonPath("$.content[0].purchasable").value(false));
  http.perform(get("/api/products?size=48")).andExpect(status().isOk())
   .andExpect(jsonPath("$.content[0].purchasable").value(true)).andExpect(jsonPath("$.content[0].variants[0].unitPrice").value(199));
  http.perform(get("/api/nav/categories/all")).andExpect(status().isOk())
   .andExpect(jsonPath("$[?(@.id == 3)].departmentId").value(org.hamcrest.Matchers.contains(1)));
 }

 @Test
 @org.springframework.transaction.annotation.Transactional
 void ownerCreatedHearingListingRemainsInformationalWithCustomContent() throws Exception {
  var jwt=org.springframework.security.oauth2.jwt.Jwt.withTokenValue("owner").header("alg","RS256")
   .issuer("https://owner.example.test/").subject("owner-Subject").audience(java.util.List.of("store-api")).claim("permissions",java.util.List.of("manage:store")).build();
  org.mockito.Mockito.when(decoder.decode("owner")).thenReturn(jwt);
  var json=new com.fasterxml.jackson.databind.ObjectMapper();
  var input=json.createObjectNode().put("name","Owner-created custom listing")
   .put("description","Information written by the owner.").put("categoryId",3);
  input.putArray("variants").addObject().put("sku","OWNER-HEARING-REGRESSION")
   .put("unitPrice",22.4).put("unitsInStock",5).put("active",true)
   .put("imageUrl","https://example.com/owner-hearing.png").putObject("options");
  var created=json.readTree(http.perform(post("/api/admin/products").header("Authorization","Bearer owner")
   .contentType("application/json").content(json.writeValueAsBytes(input)))
   .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
  long id=created.path("id").asLong();
  long variantId=created.path("variants").get(0).path("id").asLong();
  http.perform(get("/api/products/"+id)).andExpect(status().isOk())
   .andExpect(jsonPath("$.name").value("Owner-created custom listing"))
   .andExpect(jsonPath("$.departmentId").value(1)).andExpect(jsonPath("$.purchasable").value(false))
   .andExpect(jsonPath("$.variants[0].unitPrice").isEmpty())
   .andExpect(jsonPath("$.variants[0].active").value(false))
   .andExpect(jsonPath("$.variants[0].unitsInStock").value(0));
  http.perform(get("/api/products/category/3?includeDescendants=true"))
   .andExpect(status().isOk()).andExpect(jsonPath("$.content[?(@.id == "+id+")].purchasable")
    .value(org.hamcrest.Matchers.contains(false)));
  http.perform(post("/api/checkout/quote").contentType("application/json")
   .content("{\"items\":[{\"variantId\":"+variantId+",\"quantity\":1}]}"))
   .andExpect(status().isOk()).andExpect(jsonPath("$.available").value(false));
 }
}
