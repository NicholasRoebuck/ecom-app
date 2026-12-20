import { Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '@auth0/auth0-angular';
import { BehaviorSubject, catchError, combineLatest, distinctUntilChanged, map, Observable, of, shareReplay, startWith, switchMap } from 'rxjs';
import { environment } from '../../environments/environment';

export type AdminAccessState = 'signed-out' | 'checking' | 'granted' | 'denied' | 'unavailable' | 'sign-in';

@Injectable({providedIn: 'root'})
export class OwnerAccessService {
  private readonly loginError = new BehaviorSubject<string | null>(null);
  readonly loginError$ = this.loginError.asObservable();
  private readonly refreshRequests = new BehaviorSubject(0);
  readonly state$: Observable<AdminAccessState>;
  readonly isOwner$: Observable<boolean>;

  constructor(private http: HttpClient, auth: AuthService) {
    // Capture startup/callback errors early. Never retain tokens, callback codes, or raw error descriptions.
    auth.error$?.pipe(takeUntilDestroyed()).subscribe(error => {
      const code = (error as any)?.error;
      const known = ['consent_required','login_required','interaction_required','access_denied','invalid_grant','invalid_request','unauthorized_client','invalid_token','timeout'];
      this.loginError.next(known.includes(code) ? code : /invalid state/i.test((error as any)?.message || '') ? 'invalid_state' : 'sign_in_failed');
    });
    const identity = combineLatest([auth.isLoading$, auth.isAuthenticated$, auth.user$]).pipe(
      map(([loading, authenticated, user]) => ({loading, authenticated, subject: user?.sub})),
      distinctUntilChanged((left, right) => left.loading === right.loading && left.authenticated === right.authenticated && left.subject === right.subject)
    );
    this.state$ = combineLatest([identity, this.refreshRequests]).pipe(
      switchMap(([state]) => state.loading ? of<AdminAccessState>('checking') : !state.authenticated ? of<AdminAccessState>('signed-out') :
        this.verify().pipe(
          map(allowed => allowed ? 'granted' as const : 'denied' as const),
          catchError(error => of<AdminAccessState>(error.status === 403 ? 'denied' :
            error.status === 401 || ['login_required','consent_required','interaction_required'].includes(error.error) ? 'sign-in' : 'unavailable')),
          startWith<AdminAccessState>('checking'))),
      shareReplay({bufferSize: 1, refCount: true})
    );
    this.isOwner$ = this.state$.pipe(map(state => state === 'granted'), distinctUntilChanged());
  }

  refresh(): void { this.refreshRequests.next(this.refreshRequests.value + 1); }

  verify(): Observable<boolean> {
    return this.http.get<{access: string}>(environment['premearAppApiUrl'] + '/admin/access')
      .pipe(map(response => response.access === 'owner'));
  }
}
