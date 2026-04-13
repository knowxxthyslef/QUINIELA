import { Team } from './team.model';

export interface DashboardSelectionsTop3 {
  id: string;
  championTeam: Team;
  runnerUpTeam: Team;
  thirdPlaceTeam: Team;
}

export interface DashboardSelectionsGroupItem {
  group: {
    id: string;
    code: string;
    name: string;
  };
  teams: Team[];
}

export interface DashboardSelectionsKnockoutMatch {
  match: {
    id: string;
    code: string;
    name: string;
    matchDate: string | null;
    teams: Team[];
  };
  predictedTeam: Team;
}

export interface DashboardSelectionsKnockoutPhase {
  phase: {
    id: string;
    code:
      | 'ROUND_OF_32'
      | 'ROUND_OF_16'
      | 'QUARTERS'
      | 'SEMIS'
      | 'FINAL';
    name: string;
    sortOrder: number;
  };
  matches: DashboardSelectionsKnockoutMatch[];
}

export interface DashboardSelectionsResponse {
  top3: DashboardSelectionsTop3 | null;
  groups: DashboardSelectionsGroupItem[];
  knockout: DashboardSelectionsKnockoutPhase[];
}