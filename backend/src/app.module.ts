import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { GroupsModule } from './groups/groups.module';
import { TeamsModule } from './teams/teams.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PhasesModule } from './phases/phases.module';
import { NextStepModule } from './next-step/next-step.module';
import { PredictionsModule } from './predictions/predictions.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [
    PrismaModule, 
    GroupsModule,
    TeamsModule,
    UsersModule,
    AuthModule,
    PhasesModule,
    DashboardModule,
    PredictionsModule,
    NextStepModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
