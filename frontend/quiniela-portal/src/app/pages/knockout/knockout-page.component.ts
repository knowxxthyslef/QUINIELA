import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { Team } from '../../shared/models/team.model';
import { KnockoutMatchView } from '../../shared/models/knockout.model';
import { PredictionsService } from '../../shared/services/predictions.service';
import { UiFeedbackService } from '../../shared/services/ui-feedback.service';

type KnockoutSelections = Record<string, Team | null>;

@Component({
  selector: 'app-knockout-page',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatCardModule, MatIconModule],
  templateUrl: './knockout-page.component.html',
  styleUrl: './knockout-page.component.scss',
})
export class KnockoutPageComponent {
  private predictionsService = inject(PredictionsService);
  private feedback = inject(UiFeedbackService);
  private router = inject(Router);

  loading = signal(true);
  saving = signal(false);

  currentPhase = signal<{
    id: string;
    code: 'ROUND_OF_32' | 'ROUND_OF_16' | 'QUARTERS' | 'SEMIS' | 'FINAL';
    name: string;
    status: 'DRAFT' | 'OPEN' | 'CLOSED' | 'RESOLVED';
  } | null>(null);

  matches = signal<KnockoutMatchView[]>([]);
  selections = signal<KnockoutSelections>({});

  completedMatches = computed(() => {
    return this.matches().filter((match) => !!this.selections()[match.id]).length;
  });

  isComplete = computed(() => {
    return (
      this.matches().length > 0 &&
      this.matches().every((match) => !!this.selections()[match.id])
    );
  });

  constructor() {
    this.loadData();
  }

  loadData() {
    this.loading.set(true);

    this.predictionsService.getMyKnockoutPredictions().subscribe({
        next: (response) => {
        this.currentPhase.set(response.currentPhase);

        const responseMatches: KnockoutMatchView[] = [];
        const initialSelections: KnockoutSelections = {};

        for (const item of response.predictions) {
            responseMatches.push(item.match);
            initialSelections[item.match.id] = item.predictedTeam ?? null;
        }

        this.matches.set(responseMatches);
        this.selections.set(initialSelections);

        this.loading.set(false);
        },
        error: (error) => {
        this.loading.set(false);
        this.feedback.showError(
            error?.error?.message || 'No se pudieron cargar los partidos',
        );
        },
    });
    }

  selectWinner(match: KnockoutMatchView, team: Team) {
    this.selections.set({
      ...this.selections(),
      [match.id]: team,
    });
  }

  isSelected(matchId: string, teamId: string): boolean {
    return this.selections()[matchId]?.id === teamId;
  }

  getTeamImage(team: Team): string | null {
    if (!team.imagePath) {
      return null;
    }

    if (team.imagePath.startsWith('http')) {
      return team.imagePath;
    }

    return `/${team.imagePath}`;
  }

  formatPhaseLabel(code: string | null | undefined): string {
    switch (code) {
      case 'ROUND_OF_32':
        return 'Dieciseisavos';
      case 'ROUND_OF_16':
        return 'Octavos';
      case 'QUARTERS':
        return 'Cuartos';
      case 'SEMIS':
        return 'Semifinales';
      case 'FINAL':
        return 'Final';
      default:
        return 'Knockout';
    }
  }

  save() {
    if (!this.isComplete()) {
      this.feedback.showInfo('Selecciona un ganador en cada partido');
      return;
    }

    this.saving.set(true);

    const predictions = this.matches().map((match) => ({
      matchId: match.id,
      predictedTeamId: this.selections()[match.id]!.id,
    }));

    this.predictionsService.saveKnockoutPredictions({ predictions }).subscribe({
      next: () => {
        this.saving.set(false);
        this.feedback.showSuccess('Predicciones guardadas correctamente');
        this.router.navigate(['/dashboard']);
      },
      error: (error) => {
        this.saving.set(false);
        this.feedback.showError(
          error?.error?.message || 'No se pudieron guardar las predicciones',
        );
      },
    });
  }

  trackByMatchId(_: number, match: KnockoutMatchView) {
    return match.id;
  }

  trackByTeamId(_: number, team: Team) {
    return team.id;
  }
}