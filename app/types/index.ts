export type SearchResult = {
    title: string
    url: string
    content: string
}

export type Learning = {
    learning: string
    followUpQuestions: string[]
}

export type Research = {
    query: string | undefined
    queries: string[]
    searchResults: SearchResult[]
    learnings: Learning[]
    completedQueries: string[]
}


export type ResearchProgressEvent =
    | { type: 'research_started'; prompt: string; depth: number; breadth: number }
    | { type: 'query_generated'; query: string; index: number; total: number }
    | { type: 'query_started'; query: string }
    | { type: 'source_found'; query: string; url: string; title: string }
    | { type: 'source_kept'; query: string; url: string }
    | { type: 'learning_created'; query: string; learning: string }
    | { type: 'research_completed'; totalSources: number; totalLearnings: number }
    | { type: 'report_started' }
    | { type: 'report_chunk'; text: string }
    | { type: 'report_completed'; length: number }
    | { type: 'error'; message: string };

export type ResearchStreamMeta = {
    timestamp: string
    requestId?: string
}

export type ResearchStreamEvent =
    | {
          type: 'progress'
          data: ResearchProgressEvent
          meta: ResearchStreamMeta
      }
    | {
          type: 'final_report'
          data: {
              markdown: string
              filename: string
          }
          meta: ResearchStreamMeta
      }
    | {
          type: 'error'
          data: {
              message: string
          }
          meta: ResearchStreamMeta
      }
