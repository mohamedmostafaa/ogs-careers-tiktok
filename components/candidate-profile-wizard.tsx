"use client"

import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { CandidateProfileForm } from "@/components/candidate-profile-form"
import { Sparkles, FileUp } from "lucide-react"

interface CandidateProfileWizardProps {
  candidate: any
}

export function CandidateProfileWizard({ candidate }: CandidateProfileWizardProps) {
  return (
    <Tabs defaultValue="scratch" className="w-full">
      <TabsList>
        <TabsTrigger value="scratch">From Scratch</TabsTrigger>
        <TabsTrigger value="resume" className="gap-1">
          <FileUp className="h-4 w-4" /> Upload & Prefill
        </TabsTrigger>
      </TabsList>

      <TabsContent value="scratch" className="mt-4 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Start from Scratch</CardTitle>
            <CardDescription>Fill in your details manually. You can always upload a resume later.</CardDescription>
          </CardHeader>
        </Card>

        <CandidateProfileForm candidate={candidate} showResumeUpload={false} />
      </TabsContent>

      <TabsContent value="resume" className="mt-4 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" /> Upload Resume & Auto-Prefill
            </CardTitle>
            <CardDescription>
              Upload your resume and we’ll extract key information to prefill the form. Review and confirm before saving.
            </CardDescription>
          </CardHeader>
        </Card>

        <CandidateProfileForm candidate={candidate} showResumeUpload={true} />
      </TabsContent>
    </Tabs>
  )
}