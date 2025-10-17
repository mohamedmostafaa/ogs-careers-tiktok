# OGS Careers Setup Guide

## Quick Start

### 1. Database Setup (Neon)

1. Create a Neon project at [neon.tech](https://neon.tech)
2. Copy your connection string
3. Run the SQL scripts in order:

\`\`\`sql
-- Run scripts/001-create-schema.sql first
-- This creates all tables and indexes

-- Then run scripts/002-seed-data.sql
-- This adds sample data for testing
\`\`\`

### 2. Environment Variables

Add these to your `.env.local`:

\`\`\`env
# Neon Database
DATABASE_URL=postgresql://user:password@host/database

# Google Gemini AI
GOOGLE_GENERATIVE_AI_API_KEY=your_api_key_here

# Vercel Blob Storage
BLOB_READ_WRITE_TOKEN=your_blob_token_here
\`\`\`

### 3. Install and Run

\`\`\`bash
npm install
npm run dev
\`\`\`

Visit `http://localhost:3000`

## Testing the Application

### Test Accounts (from seed data)

**Employer 1:**
- Email: employer1@example.com
- Company: TechCorp Inc.

**Employer 2:**
- Email: employer2@example.com
- Company: StartupXYZ

**Candidate 1:**
- Email: candidate1@example.com
- Name: John Doe

**Candidate 2:**
- Email: candidate2@example.com
- Name: Jane Smith

### Test Flow

1. **As Employer:**
   - Sign in as employer1@example.com
   - Go to Dashboard
   - Click "Post New Job"
   - Fill in job details with requirements
   - View applications (sorted by AI match score)

2. **As Candidate:**
   - Sign in as candidate1@example.com
   - Go to "Complete Profile"
   - Upload a resume (PDF or Word)
   - Watch AI parse your resume
   - Browse jobs
   - Click "Apply" to see AI match analysis
   - Submit application

3. **Check Notifications:**
   - Click bell icon in header
   - See real-time updates

4. **View Analytics:**
   - As employer: `/employer/analytics`
   - Portal-wide: `/admin/analytics`

## AI Features

### Resume Parsing

Upload any resume and the AI will extract:
- Contact information
- Skills list
- Work experience
- Education

### Match Scoring

When applying, you'll see:
- Overall match score (0-100%)
- AI reasoning
- Your strengths for this role
- Potential gaps

## Troubleshooting

### Database Connection Issues

- Verify DATABASE_URL is correct
- Check Neon project is active
- Ensure IP is whitelisted (if applicable)

### AI Not Working

- Verify GOOGLE_GENERATIVE_AI_API_KEY is set
- Check API key has Gemini access
- Review console for error messages

### Resume Upload Fails

- Verify BLOB_READ_WRITE_TOKEN is set
- Check file size (max 5MB)
- Ensure file type is PDF or Word

## Production Checklist

- [ ] Replace demo auth with proper authentication
- [ ] Add password hashing
- [ ] Implement rate limiting
- [ ] Add input validation
- [ ] Set up error monitoring (Sentry)
- [ ] Configure CORS properly
- [ ] Add API rate limits
- [ ] Set up backup strategy
- [ ] Add logging
- [ ] Configure CDN for assets

## Support

For issues, check:
1. Console logs (browser and server)
2. Database connection
3. Environment variables
4. API key validity
