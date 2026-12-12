import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Router } from '@angular/router';
import { authGuard, adminGuard, guestGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';

type Role = 'GUEST' | 'USER' | 'ADMIN';

describe('route guards', () => {
  let router: jasmine.SpyObj<Router>;

  function as(role: Role) {
    router = jasmine.createSpyObj<Router>('Router', ['navigate'], { url: '/checkout' });
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: router },
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: signal(role !== 'GUEST'),
            isAdmin: signal(role === 'ADMIN'),
          },
        },
      ],
    });
  }

  const run = (guard: typeof authGuard) =>
    TestBed.runInInjectionContext(() => guard({} as any, {} as any));

  describe('authGuard (signed-in pages such as checkout and orders)', () => {
    it('lets a signed-in user through', () => {
      as('USER');
      expect(run(authGuard)).toBeTrue();
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('sends a guest to login and remembers where they were going', () => {
      as('GUEST');
      expect(run(authGuard)).toBeFalse();
      expect(router.navigate).toHaveBeenCalledWith(['/login'], { queryParams: { returnUrl: '/checkout' } });
    });
  });

  describe('adminGuard (back-office)', () => {
    it('lets an admin through', () => {
      as('ADMIN');
      expect(run(adminGuard)).toBeTrue();
    });

    it('sends a signed-in customer back to the shop', () => {
      as('USER');
      expect(run(adminGuard)).toBeFalse();
      expect(router.navigate).toHaveBeenCalledWith(['/']);
    });

    it('sends a guest to login', () => {
      as('GUEST');
      expect(run(adminGuard)).toBeFalse();
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
    });
  });

  describe('guestGuard (login and register pages)', () => {
    it('lets a guest see the login page', () => {
      as('GUEST');
      expect(run(guestGuard)).toBeTrue();
    });

    it('redirects a signed-in user to the home page', () => {
      as('USER');
      expect(run(guestGuard)).toBeFalse();
      expect(router.navigate).toHaveBeenCalledWith(['/']);
    });
  });
});
