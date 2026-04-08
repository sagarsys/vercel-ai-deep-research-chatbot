import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})


export const metadata: Metadata = {
  title: "Vercel AI Deep Research chatbot",
  description: "This is a chatbot built with Vercel AI SDK. It uses tool calls to do iterative deep search.",
}

export default function RootLayout({children,}: Readonly<{ children: React.ReactNode }>) {
  return (
      <html lang="en">
      <body className={`${inter.className} font-sans antialiased`}>
      {children}
      </body>
      </html>
  )
}
