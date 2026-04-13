import { Team } from './team.model';

export interface Group {
  id: string;
  code: string;
  name: string;
  teams: Team[];
}