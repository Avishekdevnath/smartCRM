-- AlterTable
ALTER TABLE "workspaces" ADD COLUMN     "daily_digest_enabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "daily_digest_time" TEXT DEFAULT '09:00',
ADD COLUMN     "followup_reminders_enabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "weekly_digest_day" TEXT DEFAULT 'MONDAY',
ADD COLUMN     "weekly_digest_enabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "weekly_digest_time" TEXT DEFAULT '09:00';
