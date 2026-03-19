import React from 'react'
import { Sidebar } from '@/components/layout/Sidebar'

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen bg-[#0A0A0B] relative overflow-hidden text-white">
      {/* Background com Grid Fino */}
      <div 
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px)
          `,
          backgroundSize: '24px 24px'
        }}
      />
      
      {/* Sidebar (Fixa à esquerda via flex) */}
      <div className="z-20 relative">
        <Sidebar />
      </div>

      {/* Conteúdo Principal da Página */}
      <main className="flex-1 h-screen overflow-y-auto z-10 relative">
        {children}
      </main>
    </div>
  )
}
