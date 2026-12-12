import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { jwtInterceptor } from './jwt.interceptor';
import { AuthService } from '../services/auth.service';

describe('jwtInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let token: string | null;
  let auth: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    token = 'access-1';
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['getAccessToken', 'refreshAccessToken', 'logout']);
    auth.getAccessToken.and.callFake(() => token);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([jwtInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('adds the Bearer token to API calls', () => {
    http.get('/api/orders/me').subscribe();
    const req = backend.expectOne('/api/orders/me');
    expect(req.request.headers.get('Authorization')).toBe('Bearer access-1');
    req.flush([]);
  });

  it('sends no header when the visitor is not signed in', () => {
    token = null;
    http.get('/api/products').subscribe();
    const req = backend.expectOne('/api/products');
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush([]);
  });

  it('never attaches a token to login or register', () => {
    http.post('/api/auth/login', {}).subscribe();
    http.post('/api/auth/register', {}).subscribe();
    backend.match(r => r.url.includes('/auth/')).forEach(req => {
      expect(req.request.headers.has('Authorization')).toBeFalse();
      req.flush({});
    });
  });

  it('on 401, refreshes the token once and retries the request', () => {
    auth.refreshAccessToken.and.callFake(() => {
      token = 'access-2';
      return of({} as any);
    });
    let body: unknown;
    http.get('/api/orders/me').subscribe(b => (body = b));

    backend.expectOne('/api/orders/me').flush(null, { status: 401, statusText: 'Unauthorized' });
    const retry = backend.expectOne('/api/orders/me');
    expect(retry.request.headers.get('Authorization')).toBe('Bearer access-2');
    retry.flush([{ id: 'o1' }]);

    expect(auth.refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(body).toEqual([{ id: 'o1' }]);
  });

  it('signs the user out when the refresh itself fails', () => {
    auth.refreshAccessToken.and.returnValue(throwError(() => new Error('refresh expired')));
    let failed = false;
    http.get('/api/orders/me').subscribe({ error: () => (failed = true) });

    backend.expectOne('/api/orders/me').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(auth.logout).toHaveBeenCalled();
    expect(failed).toBeTrue();
  });

  it('passes other errors straight through without refreshing', () => {
    let status = 0;
    http.get('/api/products').subscribe({ error: e => (status = e.status) });
    backend.expectOne('/api/products').flush(null, { status: 500, statusText: 'Server Error' });

    expect(status).toBe(500);
    expect(auth.refreshAccessToken).not.toHaveBeenCalled();
  });
});
