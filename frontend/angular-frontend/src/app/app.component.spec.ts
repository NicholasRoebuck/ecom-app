import { DepartmentContextService } from './services/department-context.service';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { AppComponent } from './app.component';
import { PendingCheckoutService } from './services/pending-checkout.service';

@Component({selector: 'app-search, app-login-status, app-cart-status', template: ''})
class NavigationStubComponent {}
@Component({selector: 'app-product-category-menu', template: ''})
class DepartmentStubComponent { activeDepartment = null; closeDepartment() {} }

describe('AppComponent', () => {
  let pending: jasmine.SpyObj<PendingCheckoutService>;
  beforeEach(async () => {
    pending = jasmine.createSpyObj('PendingCheckoutService', ['start']);
    await TestBed.configureTestingModule({imports: [RouterTestingModule],
      declarations: [AppComponent, NavigationStubComponent, DepartmentStubComponent],
      providers: [{provide: PendingCheckoutService, useValue: pending}]
    }).compileComponents();
  });
  it('starts pending checkout recovery when the app opens', () => {
    TestBed.createComponent(AppComponent);
    expect(pending.start).toHaveBeenCalledTimes(1);
  });
  it('renders the navigation and routed content outlet', () => {
    const fixture = TestBed.createComponent(AppComponent); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('header.site-navbar')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('router-outlet')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('app-cart-status')).not.toBeNull();
  });
  it('updates the navigation appearance after scrolling', () => {
    const fixture = TestBed.createComponent(AppComponent);
    spyOnProperty(window, 'scrollY', 'get').and.returnValue(10);
    fixture.componentInstance.onWindowScroll(); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('header').classList.contains('scrolled')).toBeTrue();
  });
  it('maps the footer and navbar contact links to the appropriate help sections', () => {
    const fixture = TestBed.createComponent(AppComponent); fixture.detectChanges();
    const footer = Array.from(fixture.nativeElement.querySelectorAll('footer a')) as HTMLAnchorElement[];
    expect(footer.map(link => link.getAttribute('href'))).toEqual(['/help#about', '/help#contact', '/help#help']);
    expect(fixture.nativeElement.querySelectorAll('app-product-category-menu').length).toBe(1);
    expect(fixture.nativeElement.querySelector('.mobile-menu-toggle')).toBeNull();
  });
  it('opens search and returns focus to its button on Escape', () => {
    const fixture=TestBed.createComponent(AppComponent); fixture.detectChanges();
    const button=fixture.nativeElement.querySelector('.mobile-search-toggle') as HTMLButtonElement;
    button.click(); fixture.detectChanges();expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(fixture.nativeElement.querySelector('.nav-search-categories').hidden).toBeFalse();
    spyOn(button,'focus');fixture.nativeElement.querySelector('header').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));fixture.detectChanges();
    expect(button.getAttribute('aria-expanded')).toBe('false');expect(button.focus).toHaveBeenCalled();
  });
  it('dismisses search on outside touch but keeps it open for interaction inside', () => {
    const fixture=TestBed.createComponent(AppComponent);fixture.detectChanges();
    const button=fixture.nativeElement.querySelector('.mobile-search-toggle');button.click();fixture.detectChanges();
    fixture.nativeElement.querySelector('.nav-search-categories').dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',bubbles:true}));fixture.detectChanges();
    expect(fixture.componentInstance.mobileSearchOpen).toBeTrue();
    document.body.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',bubbles:true}));fixture.detectChanges();
    expect(fixture.componentInstance.mobileSearchOpen).toBeFalse();
  });
  it('dismisses search on an outside keyboard-generated click', () => {
    const fixture=TestBed.createComponent(AppComponent);fixture.detectChanges();fixture.nativeElement.querySelector('.mobile-search-toggle').click();fixture.detectChanges();
    document.body.click();fixture.detectChanges();expect(fixture.componentInstance.mobileSearchOpen).toBeFalse();
  });
  it('keeps the cart visible in both informational and shopping departments', () => {
    const fixture=TestBed.createComponent(AppComponent);const context=TestBed.inject(DepartmentContextService);
    context.setDepartment(1);fixture.detectChanges();expect(fixture.nativeElement.querySelector('app-cart-status')).not.toBeNull();
    context.setDepartment(2);fixture.detectChanges();expect(fixture.nativeElement.querySelector('app-cart-status')).not.toBeNull();
  });
});
