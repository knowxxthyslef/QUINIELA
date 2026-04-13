import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SaveTop3Dto } from './dto/save-top3.dto';
import { SaveGroupPredictionsDto } from './dto/save-group-predictions.dto';
import { PredictionsService } from './predictions.service';
import { SaveKnockoutPredictionsDto } from './dto/save-knockout-predictions.dto';

@ApiTags('predictions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('predictions')
export class PredictionsController {
  constructor(private readonly predictionsService: PredictionsService) {}

  @Post('top3')
  saveTop3(@Req() req: any, @Body() dto: SaveTop3Dto) {
    return this.predictionsService.saveTop3(req.user.id, dto);
  }

  @Post('groups')
  saveGroupPredictions(@Req() req: any, @Body() dto: SaveGroupPredictionsDto) {
    return this.predictionsService.saveGroupPredictions(req.user.id, dto);
  }

  @Get('groups/me')
  getMyGroupPredictions(@Req() req: any) {
    return this.predictionsService.getMyGroupPredictions(req.user.id);
  }

  @Get('top3/me')
    getMyTop3(@Req() req: any) {
    return this.predictionsService.getMyTop3(req.user.id);
  }

  @Post('knockout')
  saveKnockoutPredictions(@Req() req: any, @Body() dto: SaveKnockoutPredictionsDto) {
    return this.predictionsService.saveKnockoutPredictions(req.user.id, dto);
  }

  @Get('knockout/me')
  getMyKnockoutPredictions(@Req() req: any) {
    return this.predictionsService.getMyKnockoutPredictions(req.user.id);
  }
}