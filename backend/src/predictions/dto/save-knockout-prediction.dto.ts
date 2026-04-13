import { IsUUID } from 'class-validator';

export class SaveKnockoutPredictionDto {
  @IsUUID()
  matchId: string;

  @IsUUID()
  predictedTeamId: string;
}