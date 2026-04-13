import { Team } from './team.model';

export interface KnockoutMatchView {
  id: string;
  code: string;
  name: string;
  matchDate: string | null;
  teams: Team[];
}

export interface KnockoutPredictionItem {
  match: KnockoutMatchView;
  predictedTeam: Team | null;
}

export interface GetMyKnockoutPredictionsResponse {
  currentPhase: {
    id: string;
    code: 'ROUND_OF_32' | 'ROUND_OF_16' | 'QUARTERS' | 'SEMIS' | 'FINAL';
    name: string;
    status: 'DRAFT' | 'OPEN' | 'CLOSED' | 'RESOLVED';
  } | null;
  submissionId: string | null;
  totalMatches: number;
  completedMatches: number;
  predictions: KnockoutPredictionItem[];
}

export interface SaveKnockoutPredictionItem {
  matchId: string;
  predictedTeamId: string;
}

export interface SaveKnockoutPredictionsRequest {
  predictions: SaveKnockoutPredictionItem[];
}

export interface SaveKnockoutPredictionsResponse {
  message: string;
  submissionId: string;
  isComplete: boolean;
  totalMatches: number;
  completedMatches: number;
  predictions: KnockoutPredictionItem[];
}