import type { Metadata, Viewport } from "next"
import { Bricolage_Grotesque, Figtree } from "next/font/google"

import "./globals.css"

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display" })
const body = Figtree({ subsets: ["latin"], variable: "--font-body" })

export const metadata: Metadata = {
  title: "Anime Vault",
  description: "Spin a wall of trending anime, see which episodes air this week, search the full catalogue and keep a list of what to watch.",
}
export const viewport: Viewport = { themeColor: "#13232a", colorScheme: "dark" }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  )
}
