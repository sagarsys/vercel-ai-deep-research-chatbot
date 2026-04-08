import { generateObject, streamText } from 'ai';
import { z } from 'zod';
import 'dotenv/config';
import Exa from 'exa-js';
import { Learning, Research, SearchResult, ResearchProgressEvent } from '../types';
import { SYSTEM_PROMPT } from '../constants';

const mainModel = 'openai/gpt-4o';

const exa = new Exa(process.env.EXA_API_KEY);

export const searchWeb = async (query: string) => {
    const { results } = await exa.searchAndContents(query, {
        numResults: 1,
        text: true,
    });
    return results.map(
        (r) =>
            ({
                title: r.title,
                url: r.url,
                content: r.text,
            }) as SearchResult
    );
};

export const generateSearchQueries = async (query: string, n: number = 3) => {
    const {
        object: { queries },
    } = await generateObject({
        model: mainModel,
        prompt: `Generate ${n} search queries for the following query: ${query}.
Return only JSON with this shape: {"queries":["..."]}.`,
        schema: z.object({
            queries: z.array(z.string()).min(1).max(5),
        }),
    });
    return queries;
};

export const searchAndProcess = async (
    query: string,
    accumulatedSources: SearchResult[],
    onEvent?: (event: ResearchProgressEvent) => void
) => {
    const finalSearchResults: SearchResult[] = [];
    const candidates = await searchWeb(query);
    for (const candidate of candidates) {
        onEvent?.({
            type: 'source_found',
            query,
            url: candidate.url,
            title: candidate.title,
        });

        const { object: evaluation } = await generateObject({
            model: mainModel,
            prompt: `Evaluate whether the search results are relevant and will help answer the following query: ${query}. If the page already exists in the existing results, mark it as irrelevant.

<search_results>
${JSON.stringify(candidate)}
</search_results>

<existing_results>
${JSON.stringify(accumulatedSources.map((result) => result.url))}
</existing_results>
`,
            output: 'enum',
            enum: ['relevant', 'irrelevant'],
        });

        if (evaluation === 'relevant') {
            finalSearchResults.push(candidate);
            onEvent?.({
                type: 'source_kept',
                query,
                url: candidate.url,
            });
        }
    }
    return finalSearchResults;
};

export const generateLearnings = async (query: string, searchResult: SearchResult) => {
    const { object } = await generateObject({
        model: mainModel,
        prompt: `The user is researching "${query}". The following search result were deemed relevant.
    Generate a learning and a follow-up question from the following search result:
 
    <search_result>
    ${JSON.stringify(searchResult)}
    </search_result>
    `,
        schema: z.object({
            learning: z.string(),
            followUpQuestions: z.array(z.string()),
        }),
    });
    return object as Learning;
};

export const generateReport = async (
    research: Research,
    onEvent?: (event: ResearchProgressEvent) => void
) => {
    onEvent?.({ type: 'report_started' });
    const result = streamText({
        model: mainModel,
        system: SYSTEM_PROMPT,
        prompt:
            'Generate a report based on the following research data:\n\n' +
            JSON.stringify(research, null, 2),
    });
    let report = '';
    for await (const chunk of result.textStream) {
        report += chunk;
        for (const token of chunk.split(/(\s+)/).filter(Boolean)) {
            onEvent?.({ type: 'report_chunk', text: token });
        }
    }
    onEvent?.({ type: 'report_completed', length: report.length });
    return report;
};

const deepResearchRecursive = async (
    prompt: string,
    research: Research,
    onEvent: ((event: ResearchProgressEvent) => void) | undefined,
    depth: number,
    breadth: number
) => {
    if (depth === 0) {
        return;
    }

    const queries = await generateSearchQueries(prompt, breadth);
    research.queries.push(...queries);

    for (const [index, query] of queries.entries()) {
        onEvent?.({ type: 'query_generated', query, index: index + 1, total: queries.length });
        onEvent?.({ type: 'query_started', query });
        const searchResults = await searchAndProcess(query, research.searchResults, onEvent);
        research.searchResults.push(...searchResults);
        for (const searchResult of searchResults) {
            const learnings = await generateLearnings(query, searchResult);
            research.learnings.push(learnings);
            research.completedQueries.push(query);
            onEvent?.({ type: 'learning_created', query, learning: learnings.learning });

            const newQuery = `Overall research goal: ${prompt}
        Previous search queries: ${research.completedQueries.join(', ')}
        Follow-up questions: ${learnings.followUpQuestions.join(', ')}
        `;
            await deepResearchRecursive(newQuery, research, onEvent, depth - 1, Math.ceil(breadth / 2));
        }
    }
};

export const deepResearch = async (
    prompt: string,
    onEvent?: (event: ResearchProgressEvent) => void,
    depth: number = 2,
    breadth: number = 2
) => {
    const research: Research = {
        query: prompt,
        queries: [],
        searchResults: [],
        learnings: [],
        completedQueries: [],
    };

    onEvent?.({ type: 'research_started', prompt, depth, breadth });

    try {
        await deepResearchRecursive(prompt, research, onEvent, depth, breadth);
        onEvent?.({
            type: 'research_completed',
            totalSources: research.searchResults.length,
            totalLearnings: research.learnings.length,
        });
        return research;
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown research error';
        onEvent?.({ type: 'error', message });
        throw error;
    }
};