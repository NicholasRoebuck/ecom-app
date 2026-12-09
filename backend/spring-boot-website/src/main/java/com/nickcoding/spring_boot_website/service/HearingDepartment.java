package com.nickcoding.spring_boot_website.service;
import com.nickcoding.spring_boot_website.entity.ProductCategory;
import java.util.*;
/** Existing stable department ID; renaming a department does not change its purpose. */
public final class HearingDepartment {
    public static final long ID = 1L;
    private HearingDepartment() {}
    public static Long rootId(ProductCategory category) {
        Set<ProductCategory> seen = Collections.newSetFromMap(new IdentityHashMap<>());
        while (category != null && category.getParent() != null) {
            if (!seen.add(category)) return -1L;
            category = category.getParent();
        }
        return category == null ? null : category.getId();
    }
    public static boolean informational(ProductCategory category) { return Objects.equals(ID, rootId(category)); }
}
