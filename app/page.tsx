import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Link from "next/link"
import { Sparkles, Target, TrendingUp, Users } from "lucide-react"

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="container mx-auto px-4 py-20 md:py-32">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm mb-6">
              <Sparkles className="w-4 h-4" />
              <span>AI-Powered Job Matching</span>
            </div>

            <h1 className="text-4xl md:text-6xl font-bold mb-6 text-balance">
              Find the perfect match between talent and opportunity
            </h1>

            <p className="text-xl text-muted-foreground mb-8 text-pretty max-w-2xl mx-auto">
              OGS Careers uses advanced AI to match candidates with jobs based on skills, experience, and requirements.
              Get intelligent match scores and insights.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" asChild>
                <Link href="/register?role=candidate">Find Your Next Role</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/register?role=employer">Post a Job</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="container mx-auto px-4 py-20 border-t border-border">
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="p-6 bg-card border-border">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <Target className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Smart Matching</h3>
              <p className="text-muted-foreground">
                Our AI analyzes job requirements and candidate profiles to provide accurate match scores from 0-100.
              </p>
            </Card>

            <Card className="p-6 bg-card border-border">
              <div className="w-12 h-12 rounded-lg bg-accent/10 flex items-center justify-center mb-4">
                <Users className="w-6 h-6 text-accent" />
              </div>
              <h3 className="text-xl font-semibold mb-2">For Everyone</h3>
              <p className="text-muted-foreground">
                Whether you're hiring or looking for work, OGS Careers streamlines the entire process.
              </p>
            </Card>

            <Card className="p-6 bg-card border-border">
              <div className="w-12 h-12 rounded-lg bg-chart-3/10 flex items-center justify-center mb-4">
                <TrendingUp className="w-6 h-6 text-chart-3" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Analytics & Insights</h3>
              <p className="text-muted-foreground">
                Track application metrics, view trends, and make data-driven hiring decisions.
              </p>
            </Card>
          </div>
        </section>

        {/* CTA Section */}
        <section className="container mx-auto px-4 py-20 border-t border-border">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to transform your hiring?</h2>
            <p className="text-lg text-muted-foreground mb-8">
              Join hundreds of companies and candidates using AI-powered matching.
            </p>
            <Button size="lg" asChild>
              <Link href="/register">Get Started Today</Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>&copy; 2025 OGS Careers. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
