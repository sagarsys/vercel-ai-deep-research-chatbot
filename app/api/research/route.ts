import { deepResearch, generateReport } from '@/app/lib/agents';
import {
    createErrorEvent,
    createFinalReportEvent,
    createProgressEvent,
    RESEARCH_BREADTH,
    RESEARCH_DEPTH,
    SSE_HEADERS,
    toSseMessage,
} from './stream-utils';

export async function POST(req: Request) {
    const encoder = new TextEncoder();
    const { prompt } = await req.json();
    const requestId = crypto.randomUUID();
    const filename = `research-report-${Date.now()}.md`;

    const emitProgress = (controller: ReadableStreamDefaultController<Uint8Array>, data: Parameters<typeof createProgressEvent>[1]) =>
        controller.enqueue(encoder.encode(toSseMessage(createProgressEvent(requestId, data))));

    const emitError = (controller: ReadableStreamDefaultController<Uint8Array>, message: string) =>
        controller.enqueue(encoder.encode(toSseMessage(createErrorEvent(requestId, message))));

    const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
            try {
                emitProgress(controller, {
                    type: 'research_started',
                    prompt,
                    depth: RESEARCH_DEPTH,
                    breadth: RESEARCH_BREADTH,
                });

                const research = await deepResearch(prompt, (progressEvent) => {
                    emitProgress(controller, progressEvent);
                }, RESEARCH_DEPTH, RESEARCH_BREADTH);

                const markdown = await generateReport(research, (progressEvent) => {
                    emitProgress(controller, progressEvent);
                });

                controller.enqueue(
                    encoder.encode(toSseMessage(createFinalReportEvent(requestId, markdown, filename)))
                );
            } catch (error) {
                const message =
                    error instanceof Error ? error.message : 'Unknown error while generating report';
                emitError(controller, message);
            } finally {
                controller.close();
            }
        },
    });

    return new Response(stream, {
        headers: SSE_HEADERS,
    });
}