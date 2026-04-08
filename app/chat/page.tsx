'use client'

import {useEffect, useState} from 'react';
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'

export default function Chat() {
    const [input, setInput] = useState('')
    const { messages, sendMessage, status } = useChat({
        transport: new DefaultChatTransport({ api: '/api/research' }),
    })

    useEffect(() => {
        sendMessage({ text: 'Hello I am Marcel from Vercel, I do deep research! How can I help you today?' })
    }, [])

    const isLoading = status === 'streaming' || status === 'submitted'

    return (
        <div className="flex flex-col h-screen bg-background w-1/2 mx-auto">
            <header className="border-b p-4">
                <h1 className="text-lg font-semibold">Deep Research Chatbot</h1>
            </header>

            <main className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.length === 0 && (
                    <p className="text-center text-muted-foreground mt-8">
                        Send a message to start chatting
                    </p>
                )}

                {messages.map((message) => (
                    <div
                        key={message.id}
                        className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                        <div
                            className={`max-w-[80%] rounded-lg px-4 py-2 ${
                                message.role === 'user'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-muted'
                            }`}
                        >
                            {message.parts.map((part, i) =>
                                part.type === 'text' ? <span key={i}>{part.text}</span> : null
                            )}
                        </div>
                    </div>
                ))}
            </main>

            <form
                onSubmit={(e) => {
                    e.preventDefault()
                    if (!input.trim() || isLoading) return
                    sendMessage({ text: input })
                    setInput('')
                }}
                className="border-t p-4"
            >
                <div className="flex gap-2">
                    <input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Type a message..."
                        disabled={isLoading}
                        className="flex-1 rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    <button
                        type="submit"
                        disabled={isLoading || !input.trim()}
                        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                    >
                        Send
                    </button>
                </div>
            </form>
        </div>
    )
}
