import { neon } from "@neondatabase/serverless"

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is not set")
}

export const sql = neon(process.env.DATABASE_URL)

// Provide a conventional query() that returns { rows } like pg
export const query = (text: string, params?: any[]) => sql.query(text, params as any)

// Database types
export interface User {
  id: number
  email: string
  role: "employer" | "candidate"
  created_at: Date
}

export interface Employer {
  id: number
  user_id: number
  company_name: string
  company_description?: string
  company_logo?: string
  website?: string
  created_at: Date
}

export interface Candidate {
  id: number
  user_id: number
  full_name: string
  phone?: string
  location?: string
  resume_url?: string
  resume_text?: string
  skills?: string[]
  experience_years?: number
  created_at: Date
}

export interface Job {
  id: number
  employer_id: number
  title: string
  description: string
  requirements: string[]
  location: string
  salary_range?: string
  job_type?: string
  status: "active" | "closed" | "draft"
  views: number
  created_at: Date
  updated_at: Date
}

export interface Application {
  id: number
  job_id: number
  candidate_id: number
  match_score?: number
  match_reasoning?: string
  status: "pending" | "reviewed" | "shortlisted" | "rejected" | "accepted" | "withdrawn"
  cover_letter?: string
  applied_at: Date
  updated_at: Date
}

export interface Message {
  id: number
  application_id: number
  sender_id: number
  message: string
  read: boolean
  created_at: Date
}

export interface Notification {
  id: number
  user_id: number
  type: string
  title: string
  message: string
  link?: string
  read: boolean
  created_at: Date
}
