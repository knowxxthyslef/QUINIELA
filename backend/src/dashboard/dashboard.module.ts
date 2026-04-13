import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { PhasesModule } from 'src/phases/phases.module';

@Module({
  imports: [PhasesModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}