package com.nickcoding.spring_boot_website.service;
import com.nickcoding.spring_boot_website.entity.*;
import com.nickcoding.spring_boot_website.dao.*;
import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
class HearingDepartmentTest {
 @Test void classificationUsesAncestryAndSurvivesRenaming() {
  var root=new ProductCategory();root.setId(1L);root.setCategoryName("Renamed hearing department");
  var child=new ProductCategory();child.setId(10L);child.setParent(root);
  var leaf=new ProductCategory();leaf.setId(11L);leaf.setParent(child);
  assertTrue(HearingDepartment.informational(leaf));root.setId(2L);assertFalse(HearingDepartment.informational(leaf));
 }
 @Test void legacyHearingReservationsCannotCreateNewPayments() {
  var repository=mock(ProductVariantRepository.class);
  var inventory=new CheckoutInventoryService(mock(ProductRepository.class),repository,mock(jakarta.persistence.EntityManager.class));
  var category=new ProductCategory();category.setId(1L);
  var product=new Product();product.setCategory(category);
  var variant=new ProductVariant();variant.setId(42L);variant.setProduct(product);variant.setActive(true);
  var order=new Order();var line=new OrderItem();line.setVariantId(42L);line.setQuantity(1);order.add(line);order.setInventoryStatus("RESERVED");
  when(repository.findAllById(any())).thenReturn(List.of(variant));
  assertThrows(org.springframework.web.server.ResponseStatusException.class,()->inventory.requirePurchasable(order));
  category.setId(2L);assertDoesNotThrow(()->inventory.requirePurchasable(order));
 }
}
