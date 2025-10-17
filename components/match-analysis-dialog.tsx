"use client"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Sparkles } from "lucide-react"

export function MatchAnalysisDialog({
  jobTitle,
  matchScore,
  matchReasoning,
}: {
  jobTitle: string
  matchScore?: number
  matchReasoning?: string
}) {
  if (!matchReasoning) {
    return null
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">View Analysis</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Match Analysis</DialogTitle>
          <DialogDescription className="flex items-center gap-2">
            <span>{jobTitle}</span>
            {typeof matchScore === "number" && (
              <Badge variant="secondary" className="gap-1">
                <Sparkles className="h-3 w-3" />
                {matchScore}% match
              </Badge>
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="prose dark:prose-invert whitespace-pre-wrap text-sm">
          {matchReasoning}
        </div>
      </DialogContent>
    </Dialog>
  )
}