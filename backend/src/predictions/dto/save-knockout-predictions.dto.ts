import { ArrayMinSize, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { SaveKnockoutPredictionDto } from './save-knockout-prediction.dto';

export class SaveKnockoutPredictionsDto {
  @ValidateNested({ each: true })
  @Type(() => SaveKnockoutPredictionDto)
  @ArrayMinSize(1)
  predictions: SaveKnockoutPredictionDto[];
}