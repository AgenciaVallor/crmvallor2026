import type { Metadata } from 'next'
import { DM_Sans, JetBrains_Mono, Geist } from 'next/font/google'
import './globals.css'
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'})

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400', '500'],
})

export const metadata: Metadata = {
  title: 'Clarisse System — Agência Vallor',
  description: 'Sistema de prospecção ativa com IA',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={cn(jetbrains.variable, "font-sans", geist.variable)}>
      <body className="bg-bg-base text-ink-primary font-sans antialiased">
        {children}
      </body>
    </html>
  )
}
