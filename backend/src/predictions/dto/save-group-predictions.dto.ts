import { ArrayMinSize, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { SaveGroupPredictionDto } from './save-group-prediction.dto';

export class SaveGroupPredictionsDto {
  @ValidateNested({ each: true })
  @Type(() => SaveGroupPredictionDto)
  @ArrayMinSize(1)
  predictions: SaveGroupPredictionDto[];
}