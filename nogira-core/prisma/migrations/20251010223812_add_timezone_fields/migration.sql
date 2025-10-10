-- AlterTable
ALTER TABLE "InstanceSettings" ADD COLUMN     "defaultTimezone" TEXT NOT NULL DEFAULT 'UTC';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "fullName" TEXT,
ADD COLUMN     "timezone" TEXT NOT NULL DEFAULT 'UTC';
