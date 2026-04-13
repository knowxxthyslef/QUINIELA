import { Team } from './team.model';

export interface Top3Selection {
  championTeamId: string;
  runnerUpTeamId: string;
  thirdPlaceTeamId: string;
}

export interface Top3Prediction {
  id: string;
  championTeam: Team;
  runnerUpTeam: Team;
  thirdPlaceTeam: Team;
}

export interface SaveTop3Response {
  message: string;
  submissionId: string;
  top3: Top3Prediction;
}

export interface GetMyTop3Response {
  submissionId: string | null;
  top3: Top3Prediction | null;
}

export interface SaveGroupPredictionItem {
  groupId: string;
  teamIds: string[];
}

export interface SaveGroupPredictionsRequest {
  predictions: SaveGroupPredictionItem[];
}

export interface GroupPredictionItem {
  group: {
    id: string;
    code: string;
    name: string;
  };
  teams: Team[];
}

export interface SaveGroupPredictionsResponse {
  message: string;
  submissionId: string;
  isComplete: boolean;
  totalGroups: number;
  completedGroups: number;
  predictions: GroupPredictionItem[];
}

export interface GetMyGroupPredictionsResponse {
  submissionId: string | null;
  totalGroups: number;
  completedGroups: number;
  predictions: GroupPredictionItem[];
}