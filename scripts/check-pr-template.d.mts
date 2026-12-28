export interface PrTemplateResult {
  ok: boolean
  errors: string[]
}

export interface PrTemplateOptions {
  labels?: string | readonly string[]
}

export function validatePullRequestTemplate(
  body: string,
  template?: string,
  options?: PrTemplateOptions | string | readonly string[],
): PrTemplateResult
export function runCli(argv?: string[], env?: NodeJS.ProcessEnv): number
