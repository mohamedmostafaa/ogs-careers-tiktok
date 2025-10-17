"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { MoreVertical, Edit, Archive, Trash2, CheckCircle } from "lucide-react"
import { updateJobStatus, deleteJob } from "@/app/actions/job-actions"
import { useToast } from "@/hooks/use-toast"

interface JobActionsProps {
  jobId: number
  currentStatus: string
}

export function JobActions({ jobId, currentStatus }: JobActionsProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  async function handleStatusChange(status: "active" | "closed" | "draft") {
    setIsLoading(true)
    const result = await updateJobStatus(jobId, status)

    if (result.success) {
      toast({
        title: "Status updated",
        description: `Job status changed to ${status}`,
      })
      router.refresh()
    } else {
      toast({
        title: "Error",
        description: result.error || "Failed to update status",
        variant: "destructive",
      })
    }
    setIsLoading(false)
  }

  async function handleDelete() {
    setIsLoading(true)
    const result = await deleteJob(jobId)

    if (result.success) {
      toast({
        title: "Job deleted",
        description: "The job posting has been removed",
      })
      router.push("/jobs/my-jobs")
    } else {
      toast({
        title: "Error",
        description: result.error || "Failed to delete job",
        variant: "destructive",
      })
    }
    setIsLoading(false)
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" disabled={isLoading}>
            <MoreVertical className="w-4 h-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => router.push(`/jobs/${jobId}/edit`)}>
            <Edit className="w-4 h-4 mr-2" />
            Edit Job
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {currentStatus !== "active" && (
            <DropdownMenuItem onClick={() => handleStatusChange("active")}>
              <CheckCircle className="w-4 h-4 mr-2" />
              Mark as Active
            </DropdownMenuItem>
          )}
          {currentStatus !== "closed" && (
            <DropdownMenuItem onClick={() => handleStatusChange("closed")}>
              <Archive className="w-4 h-4 mr-2" />
              Close Job
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setShowDeleteDialog(true)} className="text-destructive">
            <Trash2 className="w-4 h-4 mr-2" />
            Delete Job
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the job posting and all associated
              applications.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
