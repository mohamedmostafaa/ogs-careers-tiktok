import { generateObject } from "ai"
import { z } from "zod"

const matchResultSchema = z.object({
  score: z.number().min(0).max(100).describe("Match score from 0 to 100"),
  reasoning: z.string().describe("Detailed explanation of the match score"),
  strengths: z.array(z.string()).describe("Key strengths of the candidate"),
  gaps: z.array(z.string()).describe("Areas where candidate may not fully meet requirements"),
})

export type MatchResult = z.infer<typeof matchResultSchema>

/**
 * Compute AI-powered match score between job requirements and candidate profile
 * Uses Gemini 2.0 Flash for intelligent matching
 */
export async function computeMatch(
  jobRequirements: string[],
  candidateSkills: string[],
  resumeText: string,
  jobTitle: string,
  jobDescription: string,
): Promise<MatchResult> {
  const prompt = `You are an expert job-matching AI system. Analyze how well this candidate matches the job requirements.

JOB TITLE: ${jobTitle}

JOB DESCRIPTION: ${jobDescription}

JOB REQUIREMENTS:
${jobRequirements.map((req, i) => `${i + 1}. ${req}`).join("\n")}

CANDIDATE SKILLS: ${candidateSkills.join(", ")}

CANDIDATE RESUME:
${resumeText || "No resume text available"}

Provide a comprehensive match analysis with:
1. A numeric score from 0-100 (where 100 is a perfect match)
2. Detailed reasoning explaining the score
3. Key strengths that make this candidate a good fit
4. Any gaps or areas where the candidate may not fully meet requirements

Be objective and thorough in your analysis.`

  try {
    const { object } = await generateObject({
      model: process.env.GEMINI_MATCH_MODEL || "google/gemini-2.5-flash",
      schema: matchResultSchema,
      prompt,
    })

    return object
  } catch (error) {
    console.error("[v0] Error computing match score:", error)
    // Fallback to basic keyword matching if AI fails
    return fallbackMatch(jobRequirements, candidateSkills)
  }
}

/**
 * Fallback matching algorithm using keyword overlap
 */
function fallbackMatch(jobRequirements: string[], candidateSkills: string[]): MatchResult {
  const reqKeywords = jobRequirements
    .join(" ")
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 3)

  const skillKeywords = candidateSkills
    .join(" ")
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 3)

  const matches = reqKeywords.filter((req) => skillKeywords.some((skill) => skill.includes(req) || req.includes(skill)))

  const score = Math.min(100, Math.round((matches.length / reqKeywords.length) * 100))

  return {
    score,
    reasoning: `Basic keyword matching found ${matches.length} matches out of ${reqKeywords.length} requirement keywords.`,
    strengths: candidateSkills.slice(0, 3),
    gaps: ["AI matching temporarily unavailable - using fallback algorithm"],
  }
}
