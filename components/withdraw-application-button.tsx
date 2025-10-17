"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { useToast } from "@/hooks/use-toast"
import { withdrawApplication } from "@/app/actions/application-actions"

export function WithdrawApplicationButton({ applicationId, disabled }: { applicationId: number; disabled?: boolean }) {
  const [isPending, startTransition] = useTransition()
  const router = useRouter()
  const { toast } = useToast()

  const handleConfirm = () => {
    startTransition(async () => {
      const res = await withdrawApplication(String(applicationId))
      if (res?.success) {
        toast({ title: "Application withdrawn", description: "The employer has been notified." })
        router.refresh()
      } else {
        toast({ title: "Unable to withdraw", description: res?.error ?? "Please try again later", variant: "destructive" })
      }
    })
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" disabled={disabled || isPending}>
          Withdraw
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Withdraw application?</AlertDialogTitle>
          <AlertDialogDescription>
            This will set the status to <strong>withdrawn</strong> and notify the employer. You can’t undo this.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm} disabled={isPending}>Confirm</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}