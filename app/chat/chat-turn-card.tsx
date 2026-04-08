import { downloadMarkdown, toShortSourceLabel } from './research-utils';
import type { ChatTurn } from './types';

type Props = {
    turn: ChatTurn
}

export function ChatTurnCard({ turn }: Props) {
    return (
        <div className="space-y-3">
            <div className="flex justify-end">
                <div className="max-w-[80%] rounded-2xl bg-[#2563eb] px-4 py-3 text-base text-white">
                    {turn.prompt}
                </div>
            </div>

            <div className="flex justify-start">
                <div className="max-w-[90%] rounded-2xl border border-[#2a2f3a] bg-[#171a21] px-4 py-3 text-base">
                    <p className="text-[#9ca3af]">{turn.status}</p>

                    {turn.sources.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                            {turn.sources.map((url) => (
                                <a
                                    key={url}
                                    href={url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="rounded-md border border-[#374151] px-2 py-1 text-sm text-[#93c5fd] hover:bg-[#1f2937]"
                                >
                                    {toShortSourceLabel(url)}
                                </a>
                            ))}
                        </div>
                    )}

                    {turn.reportPreview && (
                        <p className="mt-3 whitespace-pre-wrap text-[#d1d5db]">{turn.reportPreview}</p>
                    )}

                    {turn.reportName && turn.reportMarkdown && (
                        <button
                            type="button"
                            onClick={() => downloadMarkdown(turn.reportName!, turn.reportMarkdown!)}
                            className="mt-3 rounded-lg border border-[#374151] px-3 py-1.5 text-sm text-[#e5e7eb] hover:bg-[#1f2937]"
                        >
                            Download Markdown ({turn.reportName})
                        </button>
                    )}

                    {turn.error && <p className="mt-3 text-[#f87171]">{turn.error}</p>}
                </div>
            </div>
        </div>
    );
}
