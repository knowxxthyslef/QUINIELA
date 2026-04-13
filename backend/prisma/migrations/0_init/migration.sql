-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "PhaseStatus" AS ENUM ('DRAFT', 'OPEN', 'CLOSED', 'RESOLVED');

-- CreateEnum
CREATE TYPE "SubmissionStatus" AS ENUM ('SUBMITTED', 'MISSED');

-- CreateEnum
CREATE TYPE "PhaseCode" AS ENUM ('GROUP_STAGE', 'ROUND_OF_32', 'ROUND_OF_16', 'QUARTERS', 'SEMIS', 'FINAL');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "fullName" TEXT,
    "passwordHash" TEXT NOT NULL,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "lastLoginAt" TIMESTAMP(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "teams" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "groupCode" TEXT,
    "imagePath" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "teams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "groups" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "group_teams" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,

    CONSTRAINT "group_teams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "phases" (
    "id" TEXT NOT NULL,
    "code" "PhaseCode" NOT NULL,
    "name" TEXT NOT NULL,
    "submissionOpenAt" TIMESTAMP(3) NOT NULL,
    "submissionCloseAt" TIMESTAMP(3) NOT NULL,
    "resultsPublishAt" TIMESTAMP(3),
    "status" "PhaseStatus" NOT NULL DEFAULT 'DRAFT',
    "sortOrder" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "phases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_phase_submissions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "phaseId" TEXT NOT NULL,
    "status" "SubmissionStatus" NOT NULL DEFAULT 'SUBMITTED',
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_phase_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_phase_top3_predictions" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "championTeamId" TEXT NOT NULL,
    "runnerUpTeamId" TEXT NOT NULL,
    "thirdPlaceTeamId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_phase_top3_predictions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_phase_group_predictions" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "firstTeamId" TEXT NOT NULL,
    "secondTeamId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_phase_group_predictions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "phase_best_third_teams" (
    "id" TEXT NOT NULL,
    "phaseId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "phase_best_third_teams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "knockout_match_teams" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "knockout_match_teams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "knockout_matches" (
    "id" TEXT NOT NULL,
    "phaseId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "matchDate" TIMESTAMP(3),
    "sortOrder" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "knockout_matches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_phase_knockout_predictions" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "predictedTeamId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_phase_knockout_predictions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "phase_results_top3" (
    "id" TEXT NOT NULL,
    "phaseId" TEXT NOT NULL,
    "championTeamId" TEXT NOT NULL,
    "runnerUpTeamId" TEXT NOT NULL,
    "thirdPlaceTeamId" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "phase_results_top3_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "phase_results_groups" (
    "id" TEXT NOT NULL,
    "phaseId" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "firstTeamId" TEXT NOT NULL,
    "secondTeamId" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "phase_results_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "phase_results_knockout" (
    "id" TEXT NOT NULL,
    "phaseId" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "winnerTeamId" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "phase_results_knockout_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_phase_scores" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "phaseId" TEXT NOT NULL,
    "points" INTEGER NOT NULL DEFAULT 0,
    "calculatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_phase_scores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_total_scores" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "totalPoints" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_total_scores_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "teams_code_key" ON "teams"("code");

-- CreateIndex
CREATE UNIQUE INDEX "groups_code_key" ON "groups"("code");

-- CreateIndex
CREATE UNIQUE INDEX "group_teams_groupId_teamId_key" ON "group_teams"("groupId", "teamId");

-- CreateIndex
CREATE UNIQUE INDEX "phases_code_key" ON "phases"("code");

-- CreateIndex
CREATE UNIQUE INDEX "user_phase_submissions_userId_phaseId_key" ON "user_phase_submissions"("userId", "phaseId");

-- CreateIndex
CREATE UNIQUE INDEX "user_phase_top3_predictions_submissionId_key" ON "user_phase_top3_predictions"("submissionId");

-- CreateIndex
CREATE UNIQUE INDEX "user_phase_group_predictions_submissionId_groupId_key" ON "user_phase_group_predictions"("submissionId", "groupId");

-- CreateIndex
CREATE UNIQUE INDEX "phase_best_third_teams_phaseId_teamId_key" ON "phase_best_third_teams"("phaseId", "teamId");

-- CreateIndex
CREATE UNIQUE INDEX "phase_best_third_teams_phaseId_rank_key" ON "phase_best_third_teams"("phaseId", "rank");

-- CreateIndex
CREATE UNIQUE INDEX "knockout_match_teams_matchId_teamId_key" ON "knockout_match_teams"("matchId", "teamId");

-- CreateIndex
CREATE UNIQUE INDEX "knockout_match_teams_matchId_sortOrder_key" ON "knockout_match_teams"("matchId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "knockout_matches_code_key" ON "knockout_matches"("code");

-- CreateIndex
CREATE UNIQUE INDEX "user_phase_knockout_predictions_submissionId_matchId_key" ON "user_phase_knockout_predictions"("submissionId", "matchId");

-- CreateIndex
CREATE UNIQUE INDEX "phase_results_top3_phaseId_key" ON "phase_results_top3"("phaseId");

-- CreateIndex
CREATE UNIQUE INDEX "phase_results_groups_phaseId_groupId_key" ON "phase_results_groups"("phaseId", "groupId");

-- CreateIndex
CREATE UNIQUE INDEX "phase_results_knockout_phaseId_matchId_key" ON "phase_results_knockout"("phaseId", "matchId");

-- CreateIndex
CREATE UNIQUE INDEX "user_phase_scores_userId_phaseId_key" ON "user_phase_scores"("userId", "phaseId");

-- CreateIndex
CREATE UNIQUE INDEX "user_total_scores_userId_key" ON "user_total_scores"("userId");

-- AddForeignKey
ALTER TABLE "group_teams" ADD CONSTRAINT "group_teams_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "group_teams" ADD CONSTRAINT "group_teams_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "teams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_phase_submissions" ADD CONSTRAINT "user_phase_submissions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_phase_submissions" ADD CONSTRAINT "user_phase_submissions_phaseId_fkey" FOREIGN KEY ("phaseId") REFERENCES "phases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_phase_top3_predictions" ADD CONSTRAINT "user_phase_top3_predictions_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "user_phase_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_phase_top3_predictions" ADD CONSTRAINT "user_phase_top3_predictions_championTeamId_fkey" FOREIGN KEY ("championTeamId") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_phase_top3_predictions" ADD CONSTRAINT "user_phase_top3_predictions_runnerUpTeamId_fkey" FOREIGN KEY ("runnerUpTeamId") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_phase_top3_predictions" ADD CONSTRAINT "user_phase_top3_predictions_thirdPlaceTeamId_fkey" FOREIGN KEY ("thirdPlaceTeamId") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_phase_group_predictions" ADD CONSTRAINT "user_phase_group_predictions_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "user_phase_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_phase_group_predictions" ADD CONSTRAINT "user_phase_group_predictions_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_phase_group_predictions" ADD CONSTRAINT "user_phase_group_predictions_firstTeamId_fkey" FOREIGN KEY ("firstTeamId") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_phase_group_predictions" ADD CONSTRAINT "user_phase_group_predictions_secondTeamId_fkey" FOREIGN KEY ("secondTeamId") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phase_best_third_teams" ADD CONSTRAINT "phase_best_third_teams_phaseId_fkey" FOREIGN KEY ("phaseId") REFERENCES "phases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phase_best_third_teams" ADD CONSTRAINT "phase_best_third_teams_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "teams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "knockout_match_teams" ADD CONSTRAINT "knockout_match_teams_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "knockout_matches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "knockout_match_teams" ADD CONSTRAINT "knockout_match_teams_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "teams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "knockout_matches" ADD CONSTRAINT "knockout_matches_phaseId_fkey" FOREIGN KEY ("phaseId") REFERENCES "phases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_phase_knockout_predictions" ADD CONSTRAINT "user_phase_knockout_predictions_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "user_phase_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_phase_knockout_predictions" ADD CONSTRAINT "user_phase_knockout_predictions_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "knockout_matches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_phase_knockout_predictions" ADD CONSTRAINT "user_phase_knockout_predictions_predictedTeamId_fkey" FOREIGN KEY ("predictedTeamId") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phase_results_top3" ADD CONSTRAINT "phase_results_top3_phaseId_fkey" FOREIGN KEY ("phaseId") REFERENCES "phases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phase_results_top3" ADD CONSTRAINT "phase_results_top3_championTeamId_fkey" FOREIGN KEY ("championTeamId") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phase_results_top3" ADD CONSTRAINT "phase_results_top3_runnerUpTeamId_fkey" FOREIGN KEY ("runnerUpTeamId") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phase_results_top3" ADD CONSTRAINT "phase_results_top3_thirdPlaceTeamId_fkey" FOREIGN KEY ("thirdPlaceTeamId") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phase_results_groups" ADD CONSTRAINT "phase_results_groups_phaseId_fkey" FOREIGN KEY ("phaseId") REFERENCES "phases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phase_results_groups" ADD CONSTRAINT "phase_results_groups_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phase_results_groups" ADD CONSTRAINT "phase_results_groups_firstTeamId_fkey" FOREIGN KEY ("firstTeamId") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phase_results_groups" ADD CONSTRAINT "phase_results_groups_secondTeamId_fkey" FOREIGN KEY ("secondTeamId") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phase_results_knockout" ADD CONSTRAINT "phase_results_knockout_phaseId_fkey" FOREIGN KEY ("phaseId") REFERENCES "phases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phase_results_knockout" ADD CONSTRAINT "phase_results_knockout_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "knockout_matches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phase_results_knockout" ADD CONSTRAINT "phase_results_knockout_winnerTeamId_fkey" FOREIGN KEY ("winnerTeamId") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_phase_scores" ADD CONSTRAINT "user_phase_scores_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_phase_scores" ADD CONSTRAINT "user_phase_scores_phaseId_fkey" FOREIGN KEY ("phaseId") REFERENCES "phases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_total_scores" ADD CONSTRAINT "user_total_scores_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

