import type { ResearchProgressEvent, ResearchStreamEvent } from '@/app/types';

export const RESEARCH_DEPTH = 2;
export const RESEARCH_BREADTH = 2;

export const SSE_HEADERS = {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
} as const;

export const toSseMessage = (event: ResearchStreamEvent) =>
    `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`;

export const toMeta = (requestId: string) => ({
    requestId,
    timestamp: new Date().toISOString(),
});

export const createProgressEvent = (
    requestId: string,
    data: ResearchProgressEvent
): ResearchStreamEvent => ({
    type: 'progress',
    data,
    meta: toMeta(requestId),
});

export const createErrorEvent = (requestId: string, message: string): ResearchStreamEvent => ({
    type: 'error',
    data: { message },
    meta: toMeta(requestId),
});

export const createFinalReportEvent = (
    requestId: string,
    markdown: string,
    filename: string
): ResearchStreamEvent => ({
    type: 'final_report',
    data: { markdown, filename },
    meta: toMeta(requestId),
});
