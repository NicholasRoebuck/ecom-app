import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { AuthService } from '@auth0/auth0-angular';
import { BehaviorSubject, Subject } from 'rxjs';
import { OwnerAccessService } from './owner-access.service';
import { environment } from '../../environments/environment';

describe('OwnerAccessService backend authority', () => {
  let service: OwnerAccessService;
  let http: HttpTestingController;
  let authenticated: BehaviorSubject<boolean>;
  let user: BehaviorSubject<any>;
  let errors: Subject<any>;
  const url = environment['premearAppApiUrl'] + '/admin/access';
  beforeEach(() => {
    authenticated = new BehaviorSubject(true);
    errors = new Subject<any>();
    user = new BehaviorSubject({sub: 'owner-subject'});
    TestBed.configureTestingModule({imports: [HttpClientTestingModule], providers: [
      {provide: AuthService, useValue: {isLoading$: new BehaviorSubject(false), isAuthenticated$: authenticated, user$: user, error$: errors}}
    ]});
    service = TestBed.inject(OwnerAccessService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('shows owner access only after the backend confirms it and clears it on logout', () => {
    const values: boolean[] = [];
    const sub = service.isOwner$.subscribe(value => values.push(value));
    expect(values[values.length - 1]).toBeFalse();
    http.expectOne(url).flush({access: 'owner'});
    expect(values[values.length - 1]).toBeTrue();
    authenticated.next(false);
    expect(values[values.length - 1]).toBeFalse();
    sub.unsubscribe();
  });

  it('hides owner navigation for customers and unavailable verification', () => {
    const values: boolean[] = [];
    const sub = service.isOwner$.subscribe(value => values.push(value));
    http.expectOne(url).flush({}, {status: 403, statusText: 'Forbidden'});
    expect(values[values.length - 1]).toBeFalse();
    user.next({sub: 'another-account'});
    http.expectOne(url).flush({}, {status: 503, statusText: 'Unavailable'});
    expect(values[values.length - 1]).toBeFalse();
    sub.unsubscribe();
  });

  it('cancels a stale owner check when the account changes', () => {
    const values: boolean[] = [];
    const sub = service.isOwner$.subscribe(value => values.push(value));
    const old = http.expectOne(url);
    user.next({sub: 'customer'});
    expect(old.cancelled).toBeTrue();
    http.expectOne(url).flush({}, {status: 403, statusText: 'Forbidden'});
    expect(values[values.length - 1]).toBeFalse();
    sub.unsubscribe();
  });

  it('does not call protected APIs for signed-out users', () => {
    authenticated.next(false);
    const sub = service.isOwner$.subscribe(value => expect(value).toBeFalse());
    http.expectNone(url);
    sub.unsubscribe();
  });

  it('always makes a fresh request for route verification', () => {
    service.verify().subscribe(value => expect(value).toBeTrue());
    http.expectOne(url).flush({access: 'owner'});
    service.verify().subscribe(value => expect(value).toBeFalse());
    http.expectOne(url).flush({access: 'customer'});
  });
  it('distinguishes unavailable verification from denied access and recovers through retry', () => {
    const values: string[]=[];const sub=service.state$.subscribe(state=>values.push(state));
    http.expectOne(url).flush({}, {status:503,statusText:'Unavailable'});
    expect(values[values.length-1]).toBe('unavailable');
    service.refresh();expect(values[values.length-1]).toBe('checking');
    http.expectOne(url).flush({access:'owner'});expect(values[values.length-1]).toBe('granted');
    service.refresh();http.expectOne(url).flush({}, {status:403,statusText:'Forbidden'});
    expect(values[values.length-1]).toBe('denied');sub.unsubscribe();
  });
  it('prompts a fresh sign-in when the access token cannot be used', () => {
    const values: string[]=[];const sub=service.state$.subscribe(state=>values.push(state));
    http.expectOne(url).flush({}, {status:401,statusText:'Unauthorized'});
    expect(values[values.length-1]).toBe('sign-in');sub.unsubscribe();
  });

  it('retains only a safe login error code for callback diagnostics', () => {
    errors.next({error:'consent_required',error_description:'private callback information'});
    let code:string|null=null;const sub=service.loginError$.subscribe(value=>code=value);
    expect(code).toBe('consent_required');
    errors.next({error:'unexpected-sensitive-value',message:'private data'});expect(code).toBe('sign_in_failed');sub.unsubscribe();
  });

});
