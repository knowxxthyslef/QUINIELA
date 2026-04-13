import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  DashboardSummaryResponse,
  MyScoreResponse,
  Top10Response,
} from '../models/dashboard.model';
import { DashboardSelectionsResponse } from '../models/dashboard-selections.model';
import { API_BASE_URL } from '../constants/api-base';

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private http = inject(HttpClient);
  private readonly apiUrl = API_BASE_URL;

  getSummary(): Observable<DashboardSummaryResponse> {
    return this.http.get<DashboardSummaryResponse>(
      `${this.apiUrl}/dashboard/summary`,
    );
  }

  getMyScore(): Observable<MyScoreResponse> {
    return this.http.get<MyScoreResponse>(
      `${this.apiUrl}/dashboard/my-score`,
    );
  }

  getTop10(): Observable<Top10Response> {
    return this.http.get<Top10Response>(
      `${this.apiUrl}/dashboard/top10`,
    );
  }

  getMySelections() {
    return this.http.get<DashboardSelectionsResponse>(
        `${this.apiUrl}/dashboard/my-selections`,
    );
  }
}