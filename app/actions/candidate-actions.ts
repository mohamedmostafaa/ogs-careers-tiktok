"use server"

import { put } from "@vercel/blob"
import { query } from "@/lib/db"
import { requireRole } from "@/lib/auth"
import { revalidatePath } from "next/cache"

// @ts-ignore
import PDFParser from "pdf2json"
import { GoogleGenerativeAI } from "@google/generative-ai"
import { z } from "zod"

// Simple function to extract text from PDF using pure JavaScript
async function extractTextFromPDF(pdfBuffer: Buffer): Promise<{ extractedText: string; pagesCount: number }> {
  if (!pdfBuffer || pdfBuffer.length === 0) {
    throw new Error("Invalid PDF file: empty buffer")
  }

  return new Promise((resolve, reject) => {
    const pdfParser = new PDFParser()

    pdfParser.on("pdfParser_dataReady", (pdfData: any) => {
      let extractedText = ""
      let pageCount = 0

      // Safe decoder for pdf2json text runs. Handles stray % sequences gracefully.
      const safeDecode = (t: string) => {
        try {
          return decodeURIComponent(t)
        } catch {
          try {
            return decodeURIComponent(t.replace(/%(?![0-9A-Fa-f]{2})/g, "%25"))
          } catch {
            return t
          }
        }
      }

      if (pdfData && pdfData.Pages) {
        pageCount = pdfData.Pages.length

        for (const page of pdfData.Pages) {
          if (page.Texts) {
            for (const textItem of page.Texts) {
              if (textItem.R) {
                for (const textRun of textItem.R) {
                  if (textRun.T) {
                    const decodedText = safeDecode(String(textRun.T))
                    extractedText += decodedText + " "
                  }
                }
              }
            }
          }
          extractedText += "\n\n" // page break
        }
      }

      extractedText = extractedText.trim()

      // Do not hard-fail if empty; return minimal text to allow downstream fallbacks
      if (!extractedText) {
        resolve({ extractedText: "", pagesCount: pageCount })
        return
      }

      resolve({ extractedText, pagesCount: pageCount })
    })

    pdfParser.on("pdfParser_dataError", (error: any) => {
      reject(new Error(`PDF parsing failed: ${error.parserError || error.message || "Unknown error"}`))
    })

    pdfParser.parseBuffer(pdfBuffer)
  })
}

export async function parseResume(file: File) {
  try {
    // Basic upload diagnostics
    try {
      console.info("[Resume] Upload received:", { name: (file as any)?.name, type: file.type, size: file.size })
    } catch {}

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Extract text (PDF) or fallback to UTF-8 for other types
    const text = file.type === "application/pdf" ? (await extractTextFromPDF(buffer)).extractedText : buffer.toString("utf-8")

    // Log extraction diagnostics
    console.info("[Resume] Extracted text length:", text.length)
    if (text) {
      console.debug("[Resume] Extracted text preview:", text.slice(0, 500))
    }

    // No local heuristics; rely exclusively on Gemini structured parsing

    // Attempt Gemini structured extraction if API key is present
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY
    const geminiDebug: {
      enabled: boolean
      promptLength?: number
      promptPreview?: string
      rawResponseLength?: number
      rawResponsePreview?: string
      parsedJson?: any
      validationSuccess?: boolean
    } = { enabled: Boolean(apiKey) }
    let aiData: {
      fullName?: string
      email?: string
      phone?: string
      location?: string
      skills?: string[]
      experience?: string
      education?: string
    } | null = null

    if (apiKey) {
      const schema = z.object({
        fullName: z.string(),
        email: z.string().email(),
        phone: z.string(),
        location: z.string(),
        skills: z.array(z.string()),
        experience: z.string(),
        education: z.string(),
      })

      const genAI = new GoogleGenerativeAI(
        // Support both env var names to avoid misconfiguration
        process.env.GOOGLE_GENERATIVE_AI_API_KEY || apiKey,
      )
      const modelName = process.env.GEMINI_MODEL || "gemini-2.5-flash"
      console.info("[Gemini] Using model:", modelName)
      const model = genAI.getGenerativeModel({ model: modelName })
      const prompt = [
        "You are a professional resume parser.",
        "Extract the following fields strictly and return ONLY JSON:",
        "{",
        "  \"fullName\": string,",
        "  \"email\": string,",
        "  \"phone\": string,",
        "  \"location\": string,",
        "  \"skills\": string[],",
        "  \"experience\": string,",
        "  \"education\": string",
        "}",
        "Guidelines:",
        "- Use candidate's actual name (not headings).",
        "- Prefer the email closest to contact section.",
        "- Format phone as found; do not invent.",
        "- Skills must be a list of technologies/tools/frameworks (no sentences).",
        "- Experience and Education should be concise summaries.",
        "- Output pure JSON, no Markdown code fences.",
        "- If a field is missing, output an empty string or [] for that field.",
        "- Do not include any extra keys beyond the schema.",
        "\nResume:\n" + text,
      ].join("\n")

      // Log request prompt
      geminiDebug.promptLength = prompt.length
      geminiDebug.promptPreview = prompt.slice(0, 1000)
      console.info("[Gemini] Request prompt length:", geminiDebug.promptLength)
      console.debug("[Gemini] Request prompt preview:", geminiDebug.promptPreview)

      try {
        const result = await model.generateContent({
          contents: [{ role: "user", parts: [{ text: prompt }]}],
          generationConfig: { responseMimeType: "application/json" },
        })
        const raw = (await result.response.text()).trim()
        const cleaned = raw
          .replace(/^```json\s*/i, "")
          .replace(/^```\s*/i, "")
          .replace(/```\s*$/i, "")
          .trim()

        geminiDebug.rawResponseLength = raw.length
        geminiDebug.rawResponsePreview = cleaned.slice(0, 1000)
        console.info("[Gemini] Response raw length:", geminiDebug.rawResponseLength)
        console.debug("[Gemini] Response raw preview:", geminiDebug.rawResponsePreview)

        let parsed: any = null
        try {
          parsed = JSON.parse(cleaned)
        } catch {
          const firstBrace = cleaned.indexOf("{")
          const lastBrace = cleaned.lastIndexOf("}")
          if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
            const candidate = cleaned.slice(firstBrace, lastBrace + 1)
            try {
              parsed = JSON.parse(candidate)
            } catch {
              parsed = null
            }
          }
        }

        geminiDebug.parsedJson = parsed
        const validatedRes = parsed ? schema.safeParse(parsed) : null
        geminiDebug.validationSuccess = Boolean(validatedRes?.success)
        if (validatedRes?.success) {
          aiData = validatedRes.data
          console.info("[Gemini] Structured JSON validated:", true)
          console.debug("[Gemini] Parsed JSON:", aiData)
        } else {
          console.warn("[Gemini] Validation failed; no fallbacks.")
        }
      } catch (err: any) {
        console.error("[Gemini] Structured parsing failed:", err)
        try { (geminiDebug as any).errorMessage = err?.message ?? String(err) } catch {}
      }
    }

    if (!aiData) {
      console.warn("[Gemini] No validated data returned; refusing to fallback.")
      const debug = { extractedTextLength: text.length, gemini: geminiDebug }
      return { success: false, error: "Gemini parsing failed", debug }
    }

    const data = aiData

    // Log final parsed data
    console.info("[Resume] Final parsed data:", data)

    const debug = { extractedTextLength: text.length, gemini: geminiDebug }

    return { success: true, data, debug }
  } catch (error) {
    console.error("[v0] Error parsing resume:", error)
    return { success: false, error: "Failed to parse resume" }
  }
}

export async function createOrUpdateProfile(formData: any, resumeFile: File | null) {
  try {
    const user = await requireRole("candidate")
    const userId = String(user.id)
    let resumeUrl = formData.resumeUrl

    // Upload resume to Blob if provided
    if (resumeFile) {
      const blob = await put(`resumes/${userId}-${Date.now()}.pdf`, resumeFile, {
        access: "public",
      })
      resumeUrl = blob.url
    }

    // Aggregate freeform fields into resume_text; estimate experience_years if present
    const resumeText = [formData.bio, formData.experience, formData.education].filter(Boolean).join("\n\n")
    const experienceYearsMatch = String(formData.experience || "").match(/(\d+)(?=\s*(?:years|yrs|y))/i)
    const experienceYears = experienceYearsMatch ? Number.parseInt(experienceYearsMatch[1]) : null

    // Check if candidate profile exists
    const existingRows = await query(`SELECT id FROM candidates WHERE user_id = $1`, [userId])

    if (existingRows.length > 0) {
      // Update existing profile
      await query(
        `UPDATE candidates 
         SET full_name = $1, phone = $2, location = $3, resume_url = $4, resume_text = $5,
             skills = $6, experience_years = $7
         WHERE user_id = $8`,
        [
          formData.fullName,
          formData.phone,
          formData.location,
          resumeUrl,
          resumeText || null,
          formData.skills,
          experienceYears,
          userId,
        ],
      )
    } else {
      // Create new profile
      await query(
        `INSERT INTO candidates 
         (user_id, full_name, phone, location, resume_url, resume_text, skills, experience_years)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          userId,
          formData.fullName,
          formData.phone,
          formData.location,
          resumeUrl,
          resumeText || null,
          formData.skills,
          experienceYears,
        ],
      )
    }

    revalidatePath("/candidate/profile")
    return { success: true }
  } catch (error) {
    console.error("[v0] Error saving profile:", error)
    return { success: false, error: "Failed to save profile" }
  }
}

export async function getCandidateProfile(userId: string) {
  try {
    const rows = await query(`SELECT * FROM candidates WHERE user_id = $1`, [userId])
    return { success: true, data: rows[0] || null }
  } catch (error) {
    console.error("[v0] Error fetching profile:", error)
    return { success: false, error: "Failed to fetch profile" }
  }
}
