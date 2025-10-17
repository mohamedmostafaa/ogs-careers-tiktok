# OGS Careers - AI-Powered Job Portal

A modern job portal with intelligent AI-powered candidate matching using Gemini 2.0 Flash.

## Features

- **Dual User Roles**: Separate experiences for employers and candidates
- **AI Match Scoring**: Intelligent matching using Gemini API (0-100 score with reasoning)
- **Resume Parsing**: Automatic skill extraction from uploaded resumes
- **Employer Dashboard**: View applications sorted by match score, manage candidates
- **Candidate Dashboard**: Browse jobs, apply, track applications
- **Real-time Notifications**: Get notified about new jobs and application updates
- **Analytics**: Comprehensive insights for employers and portal administrators

## Tech Stack

- **Framework**: Next.js 15 with App Router
- **Database**: PostgreSQL (Neon)
- **AI**: Gemini 2.0 Flash via Vercel AI SDK
- **Storage**: Vercel Blob for resume uploads
- **Styling**: Tailwind CSS v4 with shadcn/ui
- **Language**: TypeScript

## Quick Start

### 1. Environment Variables

Set these in the Vercel project or `.env.local`:

\`\`\`env
# Already configured in this project:
DATABASE_URL=your_neon_database_url

# You need to add:
GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key
BETTER_AUTH_SECRET=your_random_secret
BETTER_AUTH_URL=http://localhost:3000
\`\`\`

Get your Gemini API key from [Google AI Studio](https://makersuite.google.com/app/apikey)

### 2. Database Setup

Run the SQL scripts in your Neon dashboard:

1. Execute `scripts/001-create-schema.sql` (creates tables)
2. Execute `scripts/002-seed-data.sql` (adds sample data)

### 3. Run Development Server

\`\`\`bash
npm install
npm run dev
\`\`\`

Visit `http://localhost:3000`

## Core Features

### For Employers

1. **Post Jobs**: Create job listings with requirements
2. **AI-Powered Matching**: Applications automatically scored by AI
3. **Application Management**: View candidates sorted by match score
4. **Analytics Dashboard**: Track views, applications, and conversion rates
5. **Direct Communication**: Email candidates directly

### For Candidates

1. **Smart Profile**: Upload resume, AI extracts skills automatically
2. **Job Browsing**: Filter by location, type, and keywords
3. **AI Match Preview**: See your match score before applying
4. **Application Tracking**: Monitor status of all applications
5. **Notifications**: Get alerted about relevant jobs

## AI Matching System

The system uses **Gemini 2.5 Flash** to analyze:

- Job requirements vs candidate skills
- Resume content and experience
- Education background

Output includes:
- **Match Score** (0-100%)
- **Detailed Reasoning**
- **Candidate Strengths**
- **Potential Gaps**

## Database Schema

- **users**: Authentication and role management (employer/candidate)
- **employers**: Company profiles and details
- **candidates**: Candidate profiles with skills and resume
- **jobs**: Job postings with requirements and status
- **applications**: Applications with AI match scores
- **messages**: Direct messaging between users
- **notifications**: Real-time user notifications

## Project Structure

\`\`\`
├── app/
│   ├── jobs/              # Job browsing and details
│   ├── candidate/         # Candidate dashboard and profile
│   ├── employer/          # Employer dashboard and analytics
│   └── actions/           # Server actions
├── components/            # Reusable React components
├── lib/
│   ├── db.ts             # Database client (Neon)
│   ├── auth.ts           # Authentication helpers
│   └── match.ts          # AI matching logic (Gemini)
└── scripts/              # SQL migration scripts
\`\`\`

## Testing with Sample Data

The seed script creates:

**Employers:**
- employer1@example.com (TechCorp Inc.)
- employer2@example.com (StartupXYZ)

**Candidates:**
- candidate1@example.com (John Doe - Full Stack Developer)
- candidate2@example.com (Jane Smith - Product Manager)

**Jobs:**
- Senior Full Stack Developer
- Product Manager
- Machine Learning Engineer

## Key Pages

- `/` - Landing page
- `/jobs` - Browse all jobs
- `/jobs/[id]` - Job details
- `/jobs/[id]/apply` - Apply with AI match preview
- `/auth/signin` - Sign in
- `/auth/signup` - Sign up
- `/candidate/profile` - Create/edit candidate profile
- `/candidate/dashboard` - Candidate dashboard
- `/employer/dashboard` - Employer dashboard
- `/employer/applications` - View all applications
- `/employer/analytics` - Analytics dashboard
- `/notifications` - Notification center

## Production Deployment

This project is ready to deploy on Vercel:

1. Push to GitHub
2. Import to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

## Troubleshooting

**AI not working?**
- Verify `GOOGLE_GENERATIVE_AI_API_KEY` or `GEMINI_API_KEY` is set in Vars section
- Check API key is valid at [Google AI Studio](https://makersuite.google.com/app/apikey)

**Database errors?**
- Ensure SQL scripts have been executed in Neon dashboard
- Check `DATABASE_URL` is correct

**Resume upload fails?**
- Blob storage is already configured
- Check file size (max 5MB)
- Ensure file type is PDF or Word

## License

MIT
