import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { Group } from '../../shared/models/group.model';
import { Team } from '../../shared/models/team.model';
import { GroupsService } from '../../shared/services/groups.service';
import { PredictionsService } from '../../shared/services/predictions.service';
import { UiFeedbackService } from '../../shared/services/ui-feedback.service';

type GroupSelections = Record<string, Team[]>;

@Component({
  selector: 'app-group-stage-page',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatButtonModule, MatIconModule],
  templateUrl: './group-stage-page.component.html',
  styleUrl: './group-stage-page.component.scss',
})
export class GroupStagePageComponent {
  private groupsService = inject(GroupsService);
  private predictionsService = inject(PredictionsService);
  private feedback = inject(UiFeedbackService);
  private router = inject(Router);

  loading = signal(true);
  saving = signal(false);

  groups = signal<Group[]>([]);
  selections = signal<GroupSelections>({});

  completedGroups = computed(() => {
    return this.groups().filter((group) => {
      return (this.selections()[group.id]?.length ?? 0) === 2;
    }).length;
  });

  isComplete = computed(() => {
    return (
      this.groups().length > 0 &&
      this.groups().every((group) => (this.selections()[group.id]?.length ?? 0) === 2)
    );
  });

  constructor() {
    this.loadData();
  }

  loadData() {
    this.loading.set(true);

    this.groupsService.getGroups().subscribe({
      next: (groups) => {
        const initialSelections: GroupSelections = {};
        groups.forEach((group) => {
          initialSelections[group.id] = [];
        });

        this.groups.set(groups);
        this.selections.set(initialSelections);

        this.predictionsService.getMyGroupPredictions().subscribe({
          next: (response: any) => {
            if (response?.predictions?.length) {
              const patched = { ...initialSelections };

              for (const prediction of response.predictions) {
                patched[prediction.group.id] = prediction.teams;
              }

              this.selections.set(patched);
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
          error?.error?.message || 'No se pudieron cargar los grupos',
        );
      },
    });
  }

  toggleTeam(group: Group, team: Team) {
    const current = this.selections()[group.id] ?? [];
    const alreadySelected = current.some((selected) => selected.id === team.id);

    if (alreadySelected) {
      this.selections.set({
        ...this.selections(),
        [group.id]: current.filter((selected) => selected.id !== team.id),
      });
      return;
    }

    if (current.length >= 2) {
      this.feedback.showInfo('Solo puedes elegir 2 equipos por grupo');
      return;
    }

    this.selections.set({
      ...this.selections(),
      [group.id]: [...current, team],
    });
  }

  isSelected(groupId: string, teamId: string): boolean {
    return (this.selections()[groupId] ?? []).some((team) => team.id === teamId);
  }

  groupSelectionCount(groupId: string): number {
    return this.selections()[groupId]?.length ?? 0;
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

  save() {
    if (!this.isComplete()) {
      this.feedback.showInfo('Completa los 12 grupos antes de continuar');
      return;
    }

    this.saving.set(true);

    const predictions = this.groups().map((group) => {
    const selected = this.selections()[group.id];

    return {
        groupId: group.id,
        teamIds: selected.map((team) => team.id),
    };
    });

    this.predictionsService
      .saveGroupPredictions({ predictions })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.feedback.showSuccess('Clasificados guardados correctamente');
          this.router.navigate(['/dashboard']);
        },
        error: (error) => {
          this.saving.set(false);
          this.feedback.showError(
            error?.error?.message || 'No se pudieron guardar los grupos',
          );
        },
      });
  }

  trackByGroupId(_: number, group: Group) {
    return group.id;
  }

  trackByTeamId(_: number, team: Team) {
    return team.id;
  }
}