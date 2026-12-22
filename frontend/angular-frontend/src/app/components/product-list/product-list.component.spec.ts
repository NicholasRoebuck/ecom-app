import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { of, Subject } from 'rxjs';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { ProductListComponent } from './product-list.component';

describe('ProductListComponent', () => {
  it('loads the first catalog page and finishes loading when the collection is empty', async () => {
    const api = jasmine.createSpyObj('ProductService', ['getFilterOptions', 'getProductCategories', 'getProductListPaginate']);
    api.getFilterOptions.and.returnValue(of({options: []}));
    api.getProductCategories.and.returnValue(of([]));
    api.getProductListPaginate.and.returnValue(of({content: [], page: {number: 0, size: 12, totalElements: 0, totalPages: 0}}));
    await TestBed.configureTestingModule({imports: [RouterTestingModule, NgbPaginationModule], declarations: [ProductListComponent],
      providers: [{provide: ProductService, useValue: api}, {provide: CartService, useValue: {}}]}).compileComponents();
    const fixture = TestBed.createComponent(ProductListComponent); fixture.detectChanges();
    expect(api.getProductListPaginate).toHaveBeenCalledWith(0, 12, undefined, false, 'catalog');
    expect(fixture.componentInstance.products).toEqual([]);
    expect(fixture.componentInstance.loading).toBeFalse();
    expect(fixture.componentInstance.error).toBe('');
  });
  it('shows only neutral loading until category and product requests finish', async () => {
    const categories = new Subject<any[]>();
    const products = new Subject<any>();
    const api = jasmine.createSpyObj('ProductService', ['getFilterOptions', 'getProductCategories', 'getProductListPaginate']);
    api.getFilterOptions.and.returnValue(of({options: []}));
    api.getProductCategories.and.returnValue(categories);
    api.getProductListPaginate.and.returnValue(products);
    const paramMap = convertToParamMap({id: '1'}), queryParamMap = convertToParamMap({includeDescendants: 'true'});
    await TestBed.configureTestingModule({imports: [CommonModule, RouterTestingModule, NgbPaginationModule], declarations: [ProductListComponent],
      providers: [{provide: ProductService, useValue: api}, {provide: CartService, useValue: {}},
        {provide: ActivatedRoute, useValue: {paramMap: of(paramMap), queryParamMap: of(queryParamMap), snapshot: {paramMap, queryParamMap}}}]}).compileComponents();
    const fixture = TestBed.createComponent(ProductListComponent); fixture.detectChanges();
    const expectNeutral = () => {
      expect(fixture.nativeElement.querySelector('main').textContent.trim()).toBe('');
      expect(fixture.nativeElement.querySelector('.collection-header,.catalog-filters,.catalog-toolbar,.product-grid,.hearing-list')).toBeNull();
      expect(fixture.nativeElement.querySelector('main').getAttribute('aria-busy')).toBe('true');
    };
    expectNeutral();
    categories.next([{id: 1, categoryName: 'Hearing', departmentId: 1}]); fixture.detectChanges();
    expectNeutral();
    products.next({content: [], page: {number: 0, size: 12, totalElements: 0, totalPages: 0}}); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1').textContent).toBe('Hearing');
    expect(fixture.nativeElement.querySelector('.hearing-list')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.catalog-filters,.catalog-toolbar')).toBeNull();
    expect(fixture.nativeElement.querySelector('main').getAttribute('aria-busy')).toBe('false');
  });
});
