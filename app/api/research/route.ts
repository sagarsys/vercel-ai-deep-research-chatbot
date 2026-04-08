import { deepResearch, generateReport } from '@/app/lib/agents';
import { ResearchProgressEvent, ResearchStreamEvent } from '@/app/types';

export async function POST(req: Request) {
    const encoder = new TextEncoder();
    const { prompt } = await req.json();
    const requestId = crypto.randomUUID();
    const filename = `research-report-${Date.now()}.md`;

    const toSseEvent = (event: ResearchStreamEvent) => {
        return `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`;
    };

    const emitProgress = (
        controller: ReadableStreamDefaultController<Uint8Array>,
        data: ResearchProgressEvent
    ) => {
        const event: ResearchStreamEvent = {
            type: 'progress',
            data,
            meta: {
                requestId,
                timestamp: new Date().toISOString(),
            },
        };
        controller.enqueue(encoder.encode(toSseEvent(event)));
    };

    const emitError = (
        controller: ReadableStreamDefaultController<Uint8Array>,
        message: string
    ) => {
        const event: ResearchStreamEvent = {
            type: 'error',
            data: { message },
            meta: {
                requestId,
                timestamp: new Date().toISOString(),
            },
        };
        controller.enqueue(encoder.encode(toSseEvent(event)));
    };

    const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
            try {
                emitProgress(controller, {
                    type: 'research_started',
                    prompt,
                    depth: 2,
                    breadth: 2,
                });

                const research = await deepResearch(prompt, (progressEvent) => {
                    emitProgress(controller, progressEvent);
                });

                const markdown = await generateReport(research, (progressEvent) => {
                    emitProgress(controller, progressEvent);
                });

                const finalEvent: ResearchStreamEvent = {
                    type: 'final_report',
                    data: {
                        markdown,
                        filename,
                    },
                    meta: {
                        requestId,
                        timestamp: new Date().toISOString(),
                    },
                };
                controller.enqueue(encoder.encode(toSseEvent(finalEvent)));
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
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache, no-transform',
            Connection: 'keep-alive',
            'X-Accel-Buffering': 'no',
        },
    });
}