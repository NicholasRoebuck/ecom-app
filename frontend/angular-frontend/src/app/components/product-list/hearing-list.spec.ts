import { TestBed } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { RouterTestingModule } from '@angular/router/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { BehaviorSubject, of } from 'rxjs';
import { ProductListComponent } from './product-list.component';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { DepartmentContextService } from '../../services/department-context.service';

describe('Hearing information listings',()=>{
 async function setup(){
  const params=new BehaviorSubject(convertToParamMap({id:'3'}));
  const query=new BehaviorSubject(convertToParamMap({includeDescendants:'true',minPrice:'25',inStock:'true'}));
  const route={paramMap:params,queryParamMap:query,snapshot:{paramMap:params.value,queryParamMap:query.value}};
  const hearing={id:2,name:'Hearing Aids Item 1',description:'Existing detailed information.',variants:[{id:10,unitPrice:244.19,active:true,unitsInStock:3,imageUrl:'hearing.png'}],departmentId:1,purchasable:false};
  const vision={...hearing,id:158,name:'Shooting Glasses Item 2',departmentId:2,purchasable:true};
  const api=jasmine.createSpyObj('ProductService',['getProductCategories','getProductListPaginate','getFilterOptions']);
  api.getProductCategories.and.returnValue(of([{id:1,categoryName:'Hearing',departmentId:1},{id:3,categoryName:'Hearing Aids',departmentId:1,parentId:1},{id:9,categoryName:'Shooting Glasses',departmentId:2,parentId:2}]));
  api.getFilterOptions.and.returnValue(of({options:[]}));
  api.getProductListPaginate.and.callFake((page,size,category)=>of({content:category===9?[vision]:[hearing,{...hearing,id:3,name:'Hearing Aids Item 2'}],page:{number:0,size:12,totalElements:2,totalPages:1}}));
  const cart=jasmine.createSpyObj('CartService',['addToCart']);
  await TestBed.configureTestingModule({declarations:[ProductListComponent],imports:[CommonModule,RouterTestingModule,NgbPaginationModule],providers:[{provide:ProductService,useValue:api},{provide:CartService,useValue:cart},{provide:ActivatedRoute,useValue:route}]}).compileComponents();
  const fixture=TestBed.createComponent(ProductListComponent);fixture.detectChanges();return {fixture,api,cart,params,query,route,hearing};
 }
 it('keeps Hearing titles and descriptions without detail links or shopping controls',async()=>{
  const {fixture,api,cart,hearing}=await setup();const host=fixture.nativeElement;
  expect(host.querySelectorAll('.hearing-row').length).toBe(2);
  expect(host.querySelector('.hearing-media h2').textContent).toBe(hearing.name);
  expect(host.querySelector('.hearing-copy p').textContent).toBe(hearing.description);
  expect(host.querySelector('.hearing-row a')).toBeNull();expect(host.querySelector('.catalog-filters')).toBeNull();
  expect(host.querySelector('.product-price')).toBeNull();expect(host.querySelector('.product-add-button')).toBeNull();
  expect(api.getFilterOptions).not.toHaveBeenCalled();
  expect(api.getProductListPaginate).toHaveBeenCalledWith(0,12,3,true,'catalog');
  fixture.componentInstance.addToCart(hearing as any);expect(cart.addToCart).not.toHaveBeenCalled();
  expect(TestBed.inject(DepartmentContextService).informationOnly).toBeTrue();
 });
 it('renders owner-created Hearing content without commerce regardless of its name or photo',async()=>{
  const {fixture,cart,hearing}=await setup();
  const listing={...hearing,id:999,name:'Custom owner listing',description:'Owner supplied information.',variants:[{...hearing.variants[0],imageUrl:'owner-photo.png'}]};
  fixture.componentInstance.products=[listing as any];fixture.detectChanges();
  const host=fixture.nativeElement;
  expect(host.querySelector('.hearing-title').textContent).toBe(listing.name);
  expect(host.querySelector('.hearing-copy p').textContent).toBe(listing.description);
  expect(host.querySelector('.hearing-row img').getAttribute('src')).toBe('owner-photo.png');
  expect(host.querySelector('.hearing-row a')).toBeNull();
  expect(host.querySelector('.product-price')).toBeNull();
  expect(host.querySelector('.product-add-button')).toBeNull();
  fixture.componentInstance.addToCart(listing as any);expect(cart.addToCart).not.toHaveBeenCalled();
 });
 it('restores Vision shopping when switching away from Hearing',async()=>{
  const {fixture,params,query,route}=await setup();route.snapshot.queryParamMap=convertToParamMap({includeDescendants:'true'});query.next(route.snapshot.queryParamMap);
  route.snapshot.paramMap=convertToParamMap({id:'9'});params.next(route.snapshot.paramMap);fixture.detectChanges();
  expect(fixture.nativeElement.querySelector('.hearing-list')).toBeNull();
  expect(fixture.nativeElement.querySelector('.product-price')).not.toBeNull();
  expect(fixture.nativeElement.querySelector('.product-add-button')).not.toBeNull();
  expect(TestBed.inject(DepartmentContextService).informationOnly).toBeFalse();
 });
});
