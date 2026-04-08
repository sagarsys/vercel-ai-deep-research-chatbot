export type ChatTurn = {
    id: string
    prompt: string
    status: string
    reportPreview: string
    sources: string[]
    reportMarkdown: string | null
    reportName: string | null
    error: string | null
}
