import { IsUUID } from 'class-validator';

export class SaveTop3Dto {
  @IsUUID()
  championTeamId: string;

  @IsUUID()
  runnerUpTeamId: string;

  @IsUUID()
  thirdPlaceTeamId: string;
}