import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TeamsService } from '../../shared/services/teams.service';
import { PredictionsService } from '../../shared/services/predictions.service';
import { UiFeedbackService } from '../../shared/services/ui-feedback.service';
import { Team } from '../../shared/models/team.model';

type PodiumSlot = 'champion' | 'runnerUp' | 'thirdPlace';

@Component({
  selector: 'app-top3-page',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatButtonModule, MatIconModule],
  templateUrl: './top3-page.component.html',
  styleUrl: './top3-page.component.scss',
})
export class Top3PageComponent {
  private teamsService = inject(TeamsService);
  private predictionsService = inject(PredictionsService);
  private feedback = inject(UiFeedbackService);
  private router = inject(Router);

  loading = signal(true);
  saving = signal(false);

  teams = signal<Team[]>([]);
  activeSlot = signal<PodiumSlot>('champion');

  champion = signal<Team | null>(null);
  runnerUp = signal<Team | null>(null);
  thirdPlace = signal<Team | null>(null);

  selectedIds = computed(() => {
    return new Set(
      [this.champion()?.id, this.runnerUp()?.id, this.thirdPlace()?.id].filter(
        Boolean,
      ) as string[],
    );
  });

  canSave = computed(() => {
    return !!this.champion() && !!this.runnerUp() && !!this.thirdPlace();
  });

  constructor() {
    this.loadData();
  }

  loadData() {
    this.loading.set(true);

    this.teamsService.getTeams().subscribe({
      next: (teams) => {
        this.teams.set(teams);

        this.predictionsService.getMyTop3().subscribe({
          next: (response) => {
            if (response.top3) {
              this.champion.set(response.top3.championTeam);
              this.runnerUp.set(response.top3.runnerUpTeam);
              this.thirdPlace.set(response.top3.thirdPlaceTeam);
            }

            this.loading.set(false);
          },
          error: () => {
            this.loading.set(false);
          },
        });
      },
      error: (error) => {
        this.loading.set(false);
        this.feedback.showError(
          error?.error?.message || 'No se pudieron cargar los equipos',
        );
      },
    });
  }

  setActiveSlot(slot: PodiumSlot) {
    this.activeSlot.set(slot);
  }

  chooseTeam(team: Team) {
    const championId = this.champion()?.id;
    const runnerUpId = this.runnerUp()?.id;
    const thirdPlaceId = this.thirdPlace()?.id;

    const alreadyUsedElsewhere =
      (this.activeSlot() !== 'champion' && championId === team.id) ||
      (this.activeSlot() !== 'runnerUp' && runnerUpId === team.id) ||
      (this.activeSlot() !== 'thirdPlace' && thirdPlaceId === team.id);

    if (alreadyUsedElsewhere) {
      this.feedback.showInfo('Ese equipo ya fue seleccionado en otra posición');
      return;
    }

    if (this.activeSlot() === 'champion') {
      this.champion.set(team);
      return;
    }

    if (this.activeSlot() === 'runnerUp') {
      this.runnerUp.set(team);
      return;
    }

    this.thirdPlace.set(team);
  }

  clearSlot(slot: PodiumSlot) {
    if (slot === 'champion') {
      this.champion.set(null);
      return;
    }

    if (slot === 'runnerUp') {
      this.runnerUp.set(null);
      return;
    }

    this.thirdPlace.set(null);
  }

  isSelectedInCurrentSlot(teamId: string): boolean {
    if (this.activeSlot() === 'champion') {
      return this.champion()?.id === teamId;
    }

    if (this.activeSlot() === 'runnerUp') {
      return this.runnerUp()?.id === teamId;
    }

    return this.thirdPlace()?.id === teamId;
  }

  isBlocked(teamId: string): boolean {
    if (this.isSelectedInCurrentSlot(teamId)) {
      return false;
    }

    return this.selectedIds().has(teamId);
  }

  save() {
    if (!this.canSave()) {
        this.feedback.showInfo('Completa tu podio antes de continuar');
        return;
    }

    this.saving.set(true);

    this.predictionsService
        .saveTop3({
        championTeamId: this.champion()!.id,
        runnerUpTeamId: this.runnerUp()!.id,
        thirdPlaceTeamId: this.thirdPlace()!.id,
        })
        .subscribe({
        next: () => {
            this.saving.set(false);
            this.feedback.showSuccess('Top 3 guardado correctamente');
            this.router.navigate(['/groups']);
        },
        error: (error) => {
            this.saving.set(false);
            this.feedback.showError(
            error?.error?.message || 'No se pudo guardar tu Top 3',
            );
        },
        });
    }

  trackByTeamId(_: number, team: Team) {
    return team.id;
  }
}