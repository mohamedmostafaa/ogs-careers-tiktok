-- Insert sample employers
INSERT INTO users (email, password_hash, role) VALUES
  ('acme@example.com', '$2a$10$abcdefghijklmnopqrstuvwxyz123456', 'employer'),
  ('techcorp@example.com', '$2a$10$abcdefghijklmnopqrstuvwxyz123456', 'employer');

INSERT INTO employers (user_id, company_name, company_description, website) VALUES
  (1, 'Acme Corporation', 'Leading provider of innovative solutions for modern businesses', 'https://acme.example.com'),
  (2, 'TechCorp Industries', 'Cutting-edge technology company specializing in AI and cloud solutions', 'https://techcorp.example.com');

-- Insert sample jobs
INSERT INTO jobs (employer_id, title, description, requirements, location, salary_range, job_type) VALUES
  (1, 'Senior Full Stack Developer', 'We are seeking an experienced Full Stack Developer to join our growing team. You will work on cutting-edge web applications using modern technologies.', 
   ARRAY['5+ years experience with React and Node.js', 'Strong knowledge of TypeScript', 'Experience with PostgreSQL', 'Familiarity with cloud platforms (AWS/Azure)', 'Excellent problem-solving skills'],
   'San Francisco, CA', '$120,000 - $160,000', 'full-time'),
  
  (1, 'Product Manager', 'Join our product team to drive the vision and strategy for our flagship products. You will work closely with engineering, design, and business teams.',
   ARRAY['3+ years product management experience', 'Strong analytical skills', 'Experience with Agile methodologies', 'Excellent communication skills', 'Technical background preferred'],
   'Remote', '$100,000 - $140,000', 'full-time'),
  
  (2, 'Machine Learning Engineer', 'We are looking for a talented ML Engineer to build and deploy machine learning models at scale. You will work on exciting AI projects.',
   ARRAY['MS/PhD in Computer Science or related field', 'Experience with TensorFlow or PyTorch', 'Strong Python programming skills', 'Knowledge of MLOps practices', 'Experience with large-scale data processing'],
   'New York, NY', '$140,000 - $180,000', 'full-time');

-- Insert sample candidates
INSERT INTO users (email, password_hash, role) VALUES
  ('john.doe@example.com', '$2a$10$abcdefghijklmnopqrstuvwxyz123456', 'candidate'),
  ('jane.smith@example.com', '$2a$10$abcdefghijklmnopqrstuvwxyz123456', 'candidate');

INSERT INTO candidates (user_id, full_name, phone, location, skills, experience_years) VALUES
  (3, 'John Doe', '+1-555-0123', 'San Francisco, CA', 
   ARRAY['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'AWS', 'Docker', 'Git'], 6),
  
  (4, 'Jane Smith', '+1-555-0456', 'New York, NY',
   ARRAY['Python', 'TensorFlow', 'PyTorch', 'Machine Learning', 'Data Science', 'SQL', 'Kubernetes'], 4);

-- Insert sample applications
INSERT INTO applications (job_id, candidate_id, match_score, match_reasoning, status) VALUES
  (1, 1, 92, 'Excellent match: Candidate has 6 years of experience with React and Node.js, strong TypeScript skills, and AWS experience. All key requirements are met.', 'pending'),
  (3, 2, 88, 'Strong match: Candidate has solid ML background with TensorFlow and PyTorch experience. Python skills are excellent. Meets most requirements.', 'reviewed');
