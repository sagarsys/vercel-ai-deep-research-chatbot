'use client'

import { useState } from 'react';
import type { ResearchStreamEvent } from '@/app/types';
import {
    downloadMarkdown,
    formatProgressEvent,
    INPUT_PLACEHOLDER,
    parseSseEvents,
    RESEARCH_API_PATH,
} from './research-utils';

type ChatTurn = {
    id: string
    prompt: string
    progress: string[]
    reportName: string | null
    error: string | null
};

export default function Chat() {
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [turns, setTurns] = useState<ChatTurn[]>([]);

    const submitResearch = async (prompt: string) => {
        const turnId = crypto.randomUUID();
        setTurns((prev) => [
            ...prev,
            { id: turnId, prompt, progress: [], reportName: null, error: null },
        ]);
        setIsLoading(true);

        try {
            const response = await fetch(RESEARCH_API_PATH, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt }),
            });

            if (!response.ok || !response.body) {
                throw new Error('Failed to start research stream.');
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });
                const { events, rest } = parseSseEvents(buffer);
                buffer = rest;

                for (const event of events) {
                    if (event.type === 'progress') {
                        const line = formatProgressEvent(event.data);
                        setTurns((prev) =>
                            prev.map((turn) =>
                                turn.id === turnId
                                    ? { ...turn, progress: [...turn.progress, line] }
                                    : turn
                            )
                        );
                    } else if (event.type === 'final_report') {
                        downloadMarkdown(event.data.filename, event.data.markdown);
                        setTurns((prev) =>
                            prev.map((turn) =>
                                turn.id === turnId
                                    ? {
                                          ...turn,
                                          reportName: event.data.filename,
                                          progress: [...turn.progress, `Downloaded ${event.data.filename}`],
                                      }
                                    : turn
                            )
                        );
                    } else if (event.type === 'error') {
                        setTurns((prev) =>
                            prev.map((turn) =>
                                turn.id === turnId
                                    ? {
                                          ...turn,
                                          error: event.data.message,
                                          progress: [...turn.progress, `Error: ${event.data.message}`],
                                      }
                                    : turn
                            )
                        );
                    }
                }
            }
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown error';
            setTurns((prev) =>
                prev.map((turn) => (turn.id === turnId ? { ...turn, error: message } : turn))
            );
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex h-screen flex-col bg-[#0f1115] text-[#e5e7eb]">
            <header className="mx-auto w-full max-w-3xl px-4 py-4">
                <h1 className="text-sm font-medium text-[#9ca3af]">Deep Research</h1>
            </header>

            <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 overflow-y-auto px-4 pb-8">
                {turns.length === 0 && (
                    <p className="mt-16 text-center text-sm text-[#9ca3af]">
                        Ask a question to start a deep-research run.
                    </p>
                )}

                {turns.map((turn) => (
                    <div key={turn.id} className="space-y-3">
                        <div className="flex justify-end">
                            <div className="max-w-[80%] rounded-2xl bg-[#2563eb] px-4 py-3 text-sm text-white">
                                {turn.prompt}
                            </div>
                        </div>

                        <div className="flex justify-start">
                            <div className="max-w-[90%] rounded-2xl border border-[#2a2f3a] bg-[#171a21] px-4 py-3 text-sm">
                                {turn.progress.length === 0 ? (
                                    <p className="text-[#9ca3af]">Working on it...</p>
                                ) : (
                                    <div className="space-y-1">
                                        {turn.progress.map((line, idx) => (
                                            <p key={`${turn.id}-${idx}`} className="text-[#d1d5db]">
                                                {line}
                                            </p>
                                        ))}
                                    </div>
                                )}
                                {turn.reportName && (
                                    <p className="mt-3 text-[#f3f4f6]">
                                        Report ready: <span className="font-medium">{turn.reportName}</span>
                                    </p>
                                )}
                                {turn.error && (
                                    <p className="mt-3 text-[#f87171]">{turn.error}</p>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </main>

            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    if (!input.trim() || isLoading) return;
                    void submitResearch(input.trim());
                    setInput('');
                }}
                className="border-t border-[#2a2f3a] bg-[#11141b]"
            >
                <div className="mx-auto flex w-full max-w-3xl gap-2 px-4 py-4">
                    <div className="flex flex-1 items-end rounded-2xl border border-[#2a2f3a] bg-[#171a21] px-3 py-2">
                        <input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder={INPUT_PLACEHOLDER}
                            disabled={isLoading}
                            className="w-full bg-transparent text-sm text-[#e5e7eb] outline-none placeholder:text-[#6b7280]"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={isLoading || !input.trim()}
                        className="rounded-xl bg-[#2563eb] px-4 py-2 text-sm font-medium text-white hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isLoading ? 'Running...' : 'Send'}
                    </button>
                </div>
            </form>
        </div>
    );
}
