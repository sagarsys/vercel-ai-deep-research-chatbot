import type { ResearchProgressEvent, ResearchStreamEvent } from '@/app/types';

export const RESEARCH_API_PATH = '/api/research';
export const INPUT_PLACEHOLDER = 'Ask for deep research...';

export const formatProgressEvent = (data: ResearchProgressEvent): string => {
    switch (data.type) {
        case 'research_started':
            return `Research started (depth=${data.depth}, breadth=${data.breadth})`;
        case 'query_generated':
            return `Generated query ${data.index}/${data.total}: ${data.query}`;
        case 'query_started':
            return `Searching: ${data.query}`;
        case 'source_found':
            return `Source found: ${data.title} (${data.url})`;
        case 'source_kept':
            return `Source kept: ${data.url}`;
        case 'learning_created':
            return `Learning created: ${data.learning}`;
        case 'report_started':
            return 'Generating report...';
        case 'report_chunk':
            return data.text;
        case 'report_completed':
            return `Report generated (${data.length} chars).`;
        case 'research_completed':
            return `Research completed (${data.totalSources} sources, ${data.totalLearnings} learnings).`;
        case 'error':
            return `Pipeline error: ${data.message}`;
        default:
            return data satisfies never;
    }
};

export const toShortSourceLabel = (url: string) => {
    try {
        const parsed = new URL(url);
        const host = parsed.hostname.replace(/^www\./, '');
        const path = parsed.pathname === '/' ? '' : parsed.pathname;
        return `${host}${path}`.slice(0, 48);
    } catch {
        return url.slice(0, 48);
    }
};

export const downloadMarkdown = (filename: string, markdown: string) => {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
};

export const parseSseEvents = (buffer: string): { events: ResearchStreamEvent[]; rest: string } => {
    const chunks = buffer.split('\n\n');
    const rest = chunks.pop() ?? '';
    const events: ResearchStreamEvent[] = [];

    for (const chunk of chunks) {
        const dataLines = chunk
            .split('\n')
            .filter((line) => line.startsWith('data: '))
            .map((line) => line.slice(6));
        if (dataLines.length === 0) continue;
        const payload = dataLines.join('\n');
        events.push(JSON.parse(payload) as ResearchStreamEvent);
    }

    return { events, rest };
};
