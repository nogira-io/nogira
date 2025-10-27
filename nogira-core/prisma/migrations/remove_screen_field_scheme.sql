-- Migration: Remove fieldSchemeId from Screen model
-- This allows screens to be independent of field schemes and reusable

-- Step 1: Remove the foreign key constraint
ALTER TABLE "Screen" DROP CONSTRAINT "Screen_fieldSchemeId_fkey";

-- Step 2: Remove the fieldSchemeId column
ALTER TABLE "Screen" DROP COLUMN "fieldSchemeId";

-- Step 3: Update any existing screens to be independent
-- Note: This migration assumes screens will be managed through screen schemes
-- The field scheme relationship is now handled at the ScreenScheme level



