import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { DashboardService } from './dashboard.service';

@ApiTags('dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  getSummary(@Req() req: any) {
    return this.dashboardService.getSummary(req.user.id);
  }

  @Get('my-score')
  getMyScore(@Req() req: any) {
    return this.dashboardService.getMyScore(req.user.id);
  }

  @Get('top10')
  getTop10() {
    return this.dashboardService.getTop10();
  }

  @Get('my-selections')
  getMySelections(@Req() req: any) {
    return this.dashboardService.getMySelections(req.user.id);
  }
}
