-- Migration: add resume_url and resume_text to applications for per-application tailored resumes
ALTER TABLE applications
  ADD COLUMN IF NOT EXISTS resume_url VARCHAR(500);

ALTER TABLE applications
  ADD COLUMN IF NOT EXISTS resume_text TEXT;