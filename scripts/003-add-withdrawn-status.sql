-- Migration: add 'withdrawn' to applications.status
-- Safe for existing DBs; re-creates the check constraint to include 'withdrawn'

ALTER TABLE applications DROP CONSTRAINT IF EXISTS applications_status_check;
ALTER TABLE applications
  ADD CONSTRAINT applications_status_check
  CHECK (status IN ('pending', 'reviewed', 'shortlisted', 'rejected', 'accepted', 'withdrawn'));