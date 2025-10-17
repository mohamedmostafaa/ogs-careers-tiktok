import type React from "react"
import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"

const geistSans = Geist({
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  preload: false, // avoid preloading unused mono font to remove warning
})

export const metadata: Metadata = {
  title: "OGS Careers - AI-Powered Job Matching",
  description: "Smart job portal with AI-powered candidate matching",
    generator: 'v0.app'
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${geistSans.className} antialiased`}>{children}</body>
    </html>
  )
}
