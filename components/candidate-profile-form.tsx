"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Upload, Loader2, X, Sparkles } from "lucide-react"
import { createOrUpdateProfile, parseResume } from "@/app/actions/candidate-actions"

type ParsedPreview = {
  fullName?: string
  email?: string
  phone?: string
  location?: string
  skills?: string[]
  experience?: string
  education?: string
}

interface FormDataState {
  fullName: string
  phone: string
  location: string
  bio: string
  skills: string[]
  experience: string
  education: string
  resumeUrl: string
}

interface CandidateProfileFormProps {
  candidate: any
  showResumeUpload?: boolean
}

export function CandidateProfileForm({ candidate, showResumeUpload = true }: CandidateProfileFormProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [isParsing, setIsParsing] = useState(false)
  const [resumeFile, setResumeFile] = useState<File | null>(null)
  const [parsedPreview, setParsedPreview] = useState<ParsedPreview | null>(null)

  const [formData, setFormData] = useState<FormDataState>({
    fullName: candidate?.full_name || "",
    phone: candidate?.phone || "",
    location: candidate?.location || "",
    bio: candidate?.bio || "",
    skills: Array.isArray(candidate?.skills) ? (candidate?.skills as string[]) : [],
    experience: candidate?.experience || "",
    education: candidate?.education || "",
    resumeUrl: candidate?.resume_url || "",
  })

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    const validTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ]
    if (!validTypes.includes(file.type)) {
      alert("Please upload a PDF or Word document")
      return
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      alert("File size must be less than 5MB")
      return
    }

    setResumeFile(file)

    // Auto-parse resume
    setIsParsing(true)
  try {
      const result = await parseResume(file)
      // Client-side diagnostics to verify end-to-end flow
      console.log("[Client] parseResume result:", result)
      if (result?.debug?.gemini?.enabled) {
        console.log("[Client] Gemini request prompt preview:", result.debug.gemini.promptPreview)
        console.log("[Client] Gemini raw response preview:", result.debug.gemini.rawResponsePreview)
        console.log("[Client] Gemini validation success:", result.debug.gemini.validationSuccess)
      }
      if (result?.data) {
        console.log("[Client] Parsed data:", result.data)
      }
      if (result.success && result.data) {
        // Only show preview; do NOT modify the form until user requests
        setParsedPreview(result.data)
      }
    } catch (error) {
      console.error("Error parsing resume:", error)
    } finally {
      setIsParsing(false)
    }
  }

  const applyPrefillToForm = () => {
    if (!parsedPreview) return
    setFormData((prev) => ({
      ...prev,
      skills: Array.isArray(parsedPreview.skills) ? parsedPreview.skills : prev.skills,
      experience: parsedPreview.experience || prev.experience,
      education: parsedPreview.education || prev.education,
      fullName: parsedPreview.fullName || prev.fullName,
      phone: parsedPreview.phone || prev.phone,
      location: parsedPreview.location || prev.location,
    }))
  }

  const handleSkillAdd = (skill: string) => {
    if (skill && !formData.skills.includes(skill)) {
      setFormData((prev) => ({
        ...prev,
        skills: [...prev.skills, skill],
      }))
    }
  }

  const handleSkillRemove = (skill: string) => {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s: string) => s !== skill),
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const result = await createOrUpdateProfile(formData, resumeFile)

      if (result.success) {
        router.push("/jobs")
        router.refresh()
      } else {
        alert(result.error || "Failed to save profile")
      }
    } catch (error) {
      console.error("Error saving profile:", error)
      alert("An error occurred while saving your profile")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Resume Upload */}
      {showResumeUpload && (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Upload Resume
          </CardTitle>
          <CardDescription>Upload your resume to automatically extract your information</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary transition-colors">
              <Input
                id="resume"
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleFileChange}
                className="hidden"
                disabled={isParsing}
              />
              <Label htmlFor="resume" className="cursor-pointer flex flex-col items-center gap-2">
                {isParsing ? (
                  <>
                    <Loader2 className="h-10 w-10 text-primary animate-spin" />
                    <span className="text-sm font-medium">Parsing your resume...</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-10 w-10 text-muted-foreground" />
                    <span className="text-sm font-medium">
                      {resumeFile ? resumeFile.name : "Click to upload resume"}
                    </span>
                    <span className="text-xs text-muted-foreground">PDF or Word document (max 5MB)</span>
                  </>
                )}
              </Label>
            </div>

            {formData.resumeUrl && (
              <div className="text-sm text-muted-foreground">
                Current resume:{" "}
                <a
                  href={formData.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  View
                </a>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      )}

      {parsedPreview && (
        <Card>
          <CardHeader>
            <CardTitle>Parsed Resume Preview</CardTitle>
            <CardDescription>
              This is the parsing result. The form below remains unchanged until you apply the prefill.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">Full Name:</span> {parsedPreview.fullName || "—"}
              </div>
              <div>
                <span className="font-medium">Email:</span> {parsedPreview.email || "—"}
              </div>
              <div>
                <span className="font-medium">Phone:</span> {parsedPreview.phone || "—"}
              </div>
              <div className="md:col-span-2">
                <span className="font-medium">Location:</span> {parsedPreview.location || "—"}
              </div>
              <div className="md:col-span-2">
                <span className="font-medium">Experience:</span> {parsedPreview.experience || "—"}
              </div>
              <div className="md:col-span-2">
                <span className="font-medium">Education:</span> {parsedPreview.education || "—"}
              </div>
              <div className="md:col-span-2">
                <span className="font-medium">Skills:</span> {Array.isArray(parsedPreview.skills) ? parsedPreview.skills.join(", ") : "—"}
              </div>
            </div>
            <div className="mt-4">
              <Button type="button" variant="outline" onClick={applyPrefillToForm} disabled={isParsing}>
                Apply Prefill to Form
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name *</Label>
              <Input
                id="fullName"
                value={formData.fullName}
                onChange={(e) => setFormData((prev) => ({ ...prev, fullName: e.target.value }))}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              placeholder="e.g., San Francisco, CA"
              value={formData.location}
              onChange={(e) => setFormData((prev) => ({ ...prev, location: e.target.value }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="bio">Professional Summary</Label>
            <Textarea
              id="bio"
              placeholder="Brief summary of your professional background..."
              value={formData.bio}
              onChange={(e) => setFormData((prev) => ({ ...prev, bio: e.target.value }))}
              rows={4}
            />
          </div>
        </CardContent>
      </Card>

      {/* Skills */}
      <Card>
        <CardHeader>
          <CardTitle>Skills</CardTitle>
          <CardDescription>Add your technical and professional skills</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              id="skillInput"
              placeholder="Type a skill and press Enter"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault()
                  const input = e.currentTarget
                  handleSkillAdd(input.value.trim())
                  input.value = ""
                }
              }}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const input = document.getElementById("skillInput") as HTMLInputElement
                handleSkillAdd(input.value.trim())
                input.value = ""
              }}
            >
              Add
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            {formData.skills.map((skill: string) => (
              <Badge key={skill} variant="secondary" className="gap-1">
                {skill}
                <button type="button" onClick={() => handleSkillRemove(skill)} className="ml-1 hover:text-destructive">
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Experience */}
      <Card>
        <CardHeader>
          <CardTitle>Work Experience</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            id="experience"
            placeholder="Describe your work experience..."
            value={formData.experience}
            onChange={(e) => setFormData((prev) => ({ ...prev, experience: e.target.value }))}
            rows={6}
          />
        </CardContent>
      </Card>

      {/* Education */}
      <Card>
        <CardHeader>
          <CardTitle>Education</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            id="education"
            placeholder="Describe your educational background..."
            value={formData.education}
            onChange={(e) => setFormData((prev) => ({ ...prev, education: e.target.value }))}
            rows={4}
          />
        </CardContent>
      </Card>

      <div className="flex gap-4">
        <Button type="submit" disabled={isLoading || isParsing} className="flex-1">
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Profile"
          )}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
