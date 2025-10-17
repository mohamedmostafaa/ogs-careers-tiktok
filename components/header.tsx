import Link from "next/link"
import { Button } from "@/components/ui/button"
import { getSession } from "@/lib/auth"
import { sql } from "@/lib/db"
import { NotificationBell } from "@/components/notification-bell"
import { SignOutButton } from "@/components/sign-out-button"

// Match the Notification shape expected by NotificationBell
type HeaderNotification = {
  id: number
  type: string
  title: string
  message: string
  link?: string
  read: boolean
  created_at: string
}

export async function Header() {
  const user = await getSession()

  let notifications: HeaderNotification[] = []
  if (user) {
    const result = await sql`
      SELECT * FROM notifications
      WHERE user_id = ${user.id}
      ORDER BY created_at DESC
      LIMIT 20
    `
    notifications = result as HeaderNotification[]
  }

  return (
    <header className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-lg">O</span>
          </div>
          <span className="font-semibold text-xl">OGS Careers</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          <Link href="/jobs" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            Browse Jobs
          </Link>
          {user?.role === "employer" && (
            <>
              <Link
                href="/employer/dashboard"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Dashboard
              </Link>
              <Link
                href="/employer/applications"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Applications
              </Link>
            </>
          )}
          {user?.role === "candidate" && (
            <>
              <Link
                href="/candidate/dashboard"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Dashboard
              </Link>
              <Link
                href="/candidate/applications"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                My Applications
              </Link>
            </>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <NotificationBell initialNotifications={notifications} />
              <Button variant="ghost" asChild>
                <Link href={user.role === "employer" ? "/employer/dashboard" : "/candidate/dashboard"}>
                  {user.email}
                </Link>
              </Button>
              <SignOutButton />
            </>
          ) : (
            <>
              <Button variant="ghost" asChild>
                <Link href="/auth/signin">Sign In</Link>
              </Button>
              <Button asChild>
                <Link href="/auth/signup">Get Started</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
