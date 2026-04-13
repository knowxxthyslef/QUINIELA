import { Team } from './team.model';

export interface DashboardUser {
  id: string;
  email: string;
  fullName: string;
  role: 'USER' | 'ADMIN';
}

export interface DashboardCurrentPhase {
  id: string;
  code: 'GROUP_STAGE' | 'QUARTERS' | 'SEMIS' | 'FINAL';
  name: string;
  status: 'DRAFT' | 'OPEN' | 'CLOSED' | 'RESOLVED';
  submissionOpenAt: string;
  submissionCloseAt: string;
}

export interface DashboardScoreSummary {
  totalPoints: number;
  updatedAt: string | null;
  currentPhasePoints: number;
  currentPhaseCalculatedAt: string | null;
}

export interface DashboardTop3 {
  id: string;
  championTeam: Team;
  runnerUpTeam: Team;
  thirdPlaceTeam: Team;
}

export interface DashboardGroupsSummary {
  completed: number;
  total: number;
  isComplete: boolean;
}

export interface DashboardSummaryResponse {
  user: DashboardUser;
  currentPhase: DashboardCurrentPhase | null;
  score: DashboardScoreSummary;
  top3: DashboardTop3 | null;
  groups: DashboardGroupsSummary;
}

export interface MyScorePhaseItem {
  phase: {
    id: string;
    code: string;
    name: string;
  };
  points: number;
  calculatedAt: string;
}

export interface MyScoreResponse {
  totalPoints: number;
  updatedAt: string | null;
  phases: MyScorePhaseItem[];
}

export interface Top10Item {
  rank: number;
  user: {
    id: string;
    fullName: string;
    email: string;
  };
  totalPoints: number;
  updatedAt: string;
}

export interface Top10Response {
  top10: Top10Item[];
}