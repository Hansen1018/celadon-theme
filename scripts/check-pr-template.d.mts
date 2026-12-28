export interface PrTemplateResult {
  ok: boolean
  errors: string[]
}

export function validatePullRequestTemplate(body: string, template?: string): PrTemplateResult
export function runCli(argv?: string[], env?: NodeJS.ProcessEnv): number
