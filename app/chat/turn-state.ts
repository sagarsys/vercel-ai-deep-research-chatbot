import type { ResearchStreamEvent } from '@/app/types';
import type { ChatTurn } from './types';

export const createChatTurn = (id: string, prompt: string): ChatTurn => ({
    id,
    prompt,
    status: 'Starting research...',
    reportPreview: '',
    sources: [],
    reportMarkdown: null,
    reportName: null,
    error: null,
});

export const applyStreamEventToTurn = (turn: ChatTurn, event: ResearchStreamEvent): ChatTurn => {
    if (event.type === 'progress') {
        const data = event.data;
        if (data.type === 'report_chunk') {
            return { ...turn, reportPreview: `${turn.reportPreview}${data.text}` };
        }
        if (data.type === 'source_kept') {
            return {
                ...turn,
                status: 'Collecting sources...',
                sources: turn.sources.includes(data.url) ? turn.sources : [...turn.sources, data.url],
            };
        }
        if (data.type === 'query_started') return { ...turn, status: `Searching: ${data.query}` };
        if (data.type === 'report_started') return { ...turn, status: 'Writing report...' };
        if (data.type === 'report_completed') return { ...turn, status: 'Report ready.' };
        if (data.type === 'research_completed') {
            return { ...turn, status: `Done. ${data.totalSources} sources reviewed.` };
        }
        return turn;
    }

    if (event.type === 'final_report') {
        return {
            ...turn,
            reportMarkdown: event.data.markdown,
            reportName: event.data.filename,
            status: 'Report markdown is ready to download.',
        };
    }

    return { ...turn, error: event.data.message, status: 'Something went wrong.' };
};
