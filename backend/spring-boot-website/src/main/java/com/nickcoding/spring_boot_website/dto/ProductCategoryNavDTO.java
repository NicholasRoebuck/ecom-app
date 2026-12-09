package com.nickcoding.spring_boot_website.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
public class ProductCategoryNavDTO {
    private Long departmentId;
    private Long parentId;
    public ProductCategoryNavDTO(Long id, String categoryName, boolean hasChildren) {
        this.id=id; this.categoryName=categoryName; this.hasChildren=hasChildren;
    }
    private Long id;
    private String categoryName;
    private boolean hasChildren;
}