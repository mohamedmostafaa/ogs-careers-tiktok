"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Sparkles, Upload, Loader2 } from "lucide-react"
import { parseResume } from "@/app/actions/candidate-actions"
import { applyWithTailoredResume, computeMatchForParsedResume } from "@/app/actions/application-actions"

type ParsedPreview = {
  fullName?: string
  email?: string
  phone?: string
  location?: string
  skills?: string[]
  experience?: string
  education?: string
}

interface TailoredResumeApplyProps {
  jobId: number
  jobTitle: string
  companyName: string
  requirements: string[]
}

export function TailoredResumeApply({ jobId, jobTitle, companyName, requirements }: TailoredResumeApplyProps) {
  const router = useRouter()
  const [resumeFile, setResumeFile] = useState<File | null>(null)
  const [isParsing, setIsParsing] = useState(false)
  const [parsedPreview, setParsedPreview] = useState<ParsedPreview | null>(null)
  const [resumeText, setResumeText] = useState<string>("")
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [matchScore, setMatchScore] = useState<number | null>(null)
  const [matchReasoning, setMatchReasoning] = useState<string>("")
  const [isApplying, setIsApplying] = useState(false)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    setResumeFile(file)
    setParsedPreview(null)
    setMatchScore(null)
    setMatchReasoning("")
  }

  const handleParse = async () => {
    if (!resumeFile) return
    setIsParsing(true)
    try {
      const result = await parseResume(resumeFile)
      if (result.success) {
        const data = result.data as ParsedPreview
        setParsedPreview(data)
        const composedText = [data.experience, data.education, Array.isArray(data.skills) ? data.skills.join(", ") : ""].filter(Boolean).join("\n\n")
        setResumeText(composedText)
      } else {
        alert(result.error || "Failed to parse resume")
      }
    } catch (err) {
      alert("An error occurred while parsing the resume")
    } finally {
      setIsParsing(false)
    }
  }

  const handleAnalyze = async () => {
    if (!parsedPreview) return
    setIsAnalyzing(true)
    try {
      const res = await computeMatchForParsedResume(jobId.toString(), resumeText, parsedPreview.skills || [])
      if (res.success) {
        setMatchScore(res.score ?? null)
        setMatchReasoning(res.reasoning ?? "")
      } else {
        alert(res.error || "Failed to compute match")
      }
    } catch (err) {
      alert("An error occurred during AI analysis")
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleApply = async () => {
    if (!resumeFile) return
    setIsApplying(true)
    try {
      const res = await applyWithTailoredResume(jobId.toString(), resumeFile, parsedPreview?.skills || [], resumeText)
      if (res.success) {
        router.push("/candidate/dashboard")
      } else {
        alert(res.error || "Failed to submit application")
      }
    } catch (err) {
      alert("An error occurred while applying")
    } finally {
      setIsApplying(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="h-6 w-6 text-primary" />
            <CardTitle className="text-2xl">Tailor Your Application</CardTitle>
          </div>
          <CardDescription>Upload a tailored resume and preview AI match for this job</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="font-semibold mb-3">Applying to:</h3>
            <div className="border rounded-lg p-4 bg-muted/50">
              <h4 className="font-semibold text-lg mb-1">{jobTitle}</h4>
              <p className="text-sm text-muted-foreground mb-3">{companyName}</p>
              <div className="flex flex-wrap gap-2">
                {requirements?.slice(0, 6).map((req, i) => (
                  <Badge key={i} variant="outline">
                    {req}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <Label htmlFor="resumeUpload" className="flex items-center gap-2 cursor-pointer">
              <Upload className="h-4 w-4" />
              <span>Upload tailored resume (PDF)</span>
            </Label>
            <Input id="resumeUpload" type="file" accept="application/pdf" onChange={handleFileChange} />

            <div>
              <Button onClick={handleParse} disabled={!resumeFile || isParsing}>
                {isParsing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Parsing...
                  </>
                ) : (
                  "Parse Resume"
                )}
              </Button>
            </div>
          </div>

          {parsedPreview && (
            <div className="space-y-4">
              <Separator />
              <h3 className="font-semibold">Parsed Summary</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Name</p>
                  <p>{parsedPreview.fullName || "—"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Location</p>
                  <p>{parsedPreview.location || "—"}</p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-muted-foreground mb-2">Skills</p>
                  <div className="flex flex-wrap gap-2">
                    {(parsedPreview.skills || []).slice(0, 10).map((s, i) => (
                      <Badge key={i} variant="outline">{s}</Badge>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <Button onClick={handleAnalyze} disabled={isAnalyzing}>
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing...
                    </>
                  ) : (
                    "Run AI Match Analysis"
                  )}
                </Button>
                <Button variant="outline" onClick={handleApply} disabled={isApplying || !resumeFile}>
                  {isApplying ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Applying...
                    </>
                  ) : (
                    "Apply with this tailored resume"
                  )}
                </Button>
              </div>

              {typeof matchScore === "number" && (
                <div className="text-center py-6 border rounded-lg bg-muted/50 mt-4">
                  <div className="text-5xl font-bold mb-2">{matchScore}%</div>
                  <p className="text-muted-foreground">Match Score</p>
                  <Progress value={matchScore} className="mt-4 max-w-xs mx-auto" />
                </div>
              )}

              {matchReasoning && (
                <div className="mt-4">
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    <Sparkles className="h-4 w-4" /> AI Analysis
                  </h4>
                  <p className="text-muted-foreground leading-relaxed">{matchReasoning}</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}