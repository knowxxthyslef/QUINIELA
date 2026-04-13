import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../../auth/auth.service';

export const flowGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const requestedUrl = '/' + (route.routeConfig?.path ?? '');

  return authService.getMe().pipe(
    map((response) => {
      const allowedRoute = authService.resolveNextRoute(response.nextStep);

      // dashboard siempre lo dejamos como ruta final segura
      if (requestedUrl === allowedRoute) {
        return true;
      }

      // si ya puede estar en dashboard, dejamos entrar también a dashboard
      if (allowedRoute === '/dashboard' && requestedUrl === '/dashboard') {
        return true;
      }

      router.navigate([allowedRoute]);
      return false;
    }),
    catchError(() => {
      authService.logout();
      router.navigate(['/']);
      return of(false);
    }),
  );
};