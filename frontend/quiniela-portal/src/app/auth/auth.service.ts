import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthResponse, CheckEmailRequest, CheckEmailResponse, LoginRequest, MeResponse, NextStep, RegisterRequest } from './auth.model';
import { API_BASE_URL } from '../shared/constants/api-base';


@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);

  private readonly apiUrl = API_BASE_URL;
  private readonly tokenKey = 'accessToken';

  checkEmail(payload: CheckEmailRequest): Observable<CheckEmailResponse> {
    return this.http.post<CheckEmailResponse>(
      `${this.apiUrl}/auth/check-email`,
      payload,
    );
  }

  login(payload: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/login`, payload);
  }

  register(payload: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/register`, payload);
  }

  getMe(): Observable<MeResponse> {
    return this.http.get<MeResponse>(`${this.apiUrl}/auth/me`);
  }

  saveToken(token: string): void {
    localStorage.setItem(this.tokenKey, token);
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  removeToken(): void {
    localStorage.removeItem(this.tokenKey);
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  logout(): void {
    this.removeToken();
  }

  resolveNextRoute(nextStep: NextStep): string {
    switch (nextStep) {
      case 'TOP3':
        return '/top-3';
      case 'GROUPS':
        return '/groups';
      case 'KNOCKOUT':
        return '/knockout';
      case 'DASHBOARD':
      default:
        return '/dashboard';
    }
  }
}