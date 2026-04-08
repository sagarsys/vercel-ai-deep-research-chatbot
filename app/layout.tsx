import type { Metadata } from 'next'
import './globals.css'


export const metadata: Metadata = {
  title: "Vercel AI Deep Research chatbot",
  description: "This is a chatbot built with Vercel AI SDK. It uses tool calls to do iterative deep search.",
}

export default function RootLayout({children,}: Readonly<{ children: React.ReactNode }>) {
  return (
      <html lang="en">
      <body className="font-sans antialiased">
      {children}
      </body>
      </html>
  )
}
