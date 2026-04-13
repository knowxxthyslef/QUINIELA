import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  GetMyGroupPredictionsResponse,
  GetMyTop3Response,
  SaveGroupPredictionsRequest,
  SaveGroupPredictionsResponse,
  SaveTop3Response,
  Top3Selection,
} from '../models/predictions.model';
import {
  GetMyKnockoutPredictionsResponse,
  SaveKnockoutPredictionsRequest,
  SaveKnockoutPredictionsResponse,
} from '../models/knockout.model';
import { API_BASE_URL } from '../constants/api-base';

@Injectable({
  providedIn: 'root',
})
export class PredictionsService {
  private http = inject(HttpClient);
  private readonly apiUrl = API_BASE_URL;

  getMyTop3(): Observable<GetMyTop3Response> {
    return this.http.get<GetMyTop3Response>(`${this.apiUrl}/predictions/top3/me`);
  }

  saveTop3(payload: Top3Selection): Observable<SaveTop3Response> {
    return this.http.post<SaveTop3Response>(
      `${this.apiUrl}/predictions/top3`,
      payload,
    );
  }

  getMyGroupPredictions(): Observable<GetMyGroupPredictionsResponse> {
    return this.http.get<GetMyGroupPredictionsResponse>(
      `${this.apiUrl}/predictions/groups/me`,
    );
  }

  saveGroupPredictions(
    payload: SaveGroupPredictionsRequest,
  ): Observable<SaveGroupPredictionsResponse> {
    return this.http.post<SaveGroupPredictionsResponse>(
      `${this.apiUrl}/predictions/groups`,
      payload,
    );
  }

  getMyKnockoutPredictions(): Observable<GetMyKnockoutPredictionsResponse> {
    return this.http.get<GetMyKnockoutPredictionsResponse>(
      `${this.apiUrl}/predictions/knockout/me`,
    );
  }

  saveKnockoutPredictions(
    payload: SaveKnockoutPredictionsRequest,
  ): Observable<SaveKnockoutPredictionsResponse> {
    return this.http.post<SaveKnockoutPredictionsResponse>(
      `${this.apiUrl}/predictions/knockout`,
      payload,
    );
  }
}