import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { AuthService } from '../../auth/auth.service';
import { UiFeedbackService } from '../../shared/services/ui-feedback.service';
import { DashboardService } from '../../shared/services/dashboard.service';
import {
  DashboardSummaryResponse,
  Top10Response,
} from '../../shared/models/dashboard.model';
import { DashboardSelectionsResponse } from '../../shared/models/dashboard-selections.model';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatButtonModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  private authService = inject(AuthService);
  private dashboardService = inject(DashboardService);
  private feedback = inject(UiFeedbackService);
  private router = inject(Router);

  loading = signal(true);

  summary = signal<DashboardSummaryResponse | null>(null);
  leaderboard = signal<Top10Response['top10']>([]);
  selections = signal<DashboardSelectionsResponse | null>(null);
  

  constructor() {
    this.loadData();
  }

  loadData() {
    this.loading.set(true);

    forkJoin({
      summary: this.dashboardService.getSummary(),
      top10: this.dashboardService.getTop10(),
      selections: this.dashboardService.getMySelections(),
    }).subscribe({
      next: ({ summary, top10, selections }) => {
        this.summary.set(summary);
        this.leaderboard.set(top10.top10);
        this.selections.set(selections);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);

        const status = error?.status;
        const message =
          error?.error?.message || 'No se pudo cargar el dashboard';

        if (status === 401 || status === 403) {
          this.authService.logout();
          this.router.navigate(['/']);
          return;
        }

        this.feedback.showError(message);
      },
    });
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }

  getTeamImage(imagePath: string | null | undefined): string | null {
    if (!imagePath) {
      return null;
    }

    if (imagePath.startsWith('http')) {
      return imagePath;
    }

    return `/${imagePath}`;
  }

  formatPhaseLabel(code: string | null | undefined): string {
    switch (code) {
      case 'GROUP_STAGE':
        return 'Fase de grupos';
      case 'QUARTERS':
        return 'Cuartos de final';
      case 'SEMIS':
        return 'Semifinales';
      case 'FINAL':
        return 'Final';
      default:
        return 'Sin fase activa';
    }
  }

  formatPhaseStatus(status: string | null | undefined): string {
    switch (status) {
      case 'DRAFT':
        return 'Próximamente';
      case 'OPEN':
        return 'Abierta';
      case 'CLOSED':
        return 'Cerrada';
      case 'RESOLVED':
        return 'Resuelta';
      default:
        return '';
    }
  }

  isCurrentUserTop10User(userId: string): boolean {
    return this.summary()?.user.id === userId;
  }

  formatSelectionPhaseLabel(code: string | null | undefined): string {
    switch (code) {
      case 'ROUND_OF_32':
        return '32vos';
      case 'ROUND_OF_16':
        return '16vos';
      case 'QUARTERS':
        return 'Cuartos';
      case 'SEMIS':
        return 'Semis';
      case 'FINAL':
        return 'Final y 3er lugar';
      default:
        return 'Fase';
    }
  }

  hasSelectionsInPhase(matches: { predictedTeam: unknown }[]): boolean {
    return matches.length > 0;
  }
}