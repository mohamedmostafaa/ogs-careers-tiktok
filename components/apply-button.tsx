"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Loader2, FilePlus2, UserCheck } from "lucide-react"
import { applyToJobWithScore } from "@/app/actions/application-actions"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

interface ApplyButtonProps {
  jobId: number
  matchScore: number
}

export function ApplyButton({ jobId, matchScore }: ApplyButtonProps) {
  const router = useRouter()
  const [isApplying, setIsApplying] = useState(false)
  const [open, setOpen] = useState(false)

  const handleApplyCurrentProfile = async () => {
    setIsApplying(true)
    try {
      const result = await applyToJobWithScore(jobId.toString(), matchScore)
      if (result.success) {
        router.push("/candidate/dashboard")
      } else {
        alert(result.error || "Failed to apply")
      }
    } catch (error) {
      alert("An error occurred while applying")
    } finally {
      setIsApplying(false)
      setOpen(false)
    }
  }

  const handleGoTailor = () => {
    router.push(`/jobs/${jobId}/tailor`)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="w-full" disabled={isApplying}>
          Apply
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>How would you like to apply?</DialogTitle>
          <DialogDescription>
            Choose to apply using your current profile or upload a tailored resume for this job.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
          <Button onClick={handleApplyCurrentProfile} disabled={isApplying}>
            {isApplying ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Applying...
              </>
            ) : (
              <>
                <UserCheck className="mr-2 h-4 w-4" />
                Use Current Profile
              </>
            )}
          </Button>
          <Button variant="outline" onClick={handleGoTailor}>
            <FilePlus2 className="mr-2 h-4 w-4" />
            Upload Tailored Resume
          </Button>
        </div>
        <DialogFooter></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
