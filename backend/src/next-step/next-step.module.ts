import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { PhasesModule } from '../phases/phases.module';
import { NextStepService } from './next-step.service';

@Module({
  imports: [UsersModule, PhasesModule],
  providers: [NextStepService],
  exports: [NextStepService],
})
export class NextStepModule {}