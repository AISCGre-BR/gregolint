import { GabcParser } from './parser/gabc-parser';
import { ParseError } from './parser/types';
import { DocumentValidator } from './validation/validator';
import { analyzeSemantics } from './validation/semantic-analyzer';

export type LintSeverity = 'error' | 'warning' | 'info';

export interface LintOptions {
  minSeverity?: LintSeverity;
  ignoreCodes?: string[];
}

const severityOrder: Record<LintSeverity, number> = {
  error: 0,
  warning: 1,
  info: 2
};

export function lintGabcText(text: string, options: LintOptions = {}): ParseError[] {
  const minSeverity = options.minSeverity ?? 'info';
  const ignoreCodes = new Set(options.ignoreCodes ?? []);

  const parser = new GabcParser(text);
  const parsedDoc = parser.parse();

  const validator = new DocumentValidator();
  const ruleErrors = validator.validate(parsedDoc);
  const semanticErrors = analyzeSemantics(parsedDoc);

  const all = [...ruleErrors, ...semanticErrors];

  return all.filter(diagnostic => {
    if (diagnostic.code && ignoreCodes.has(String(diagnostic.code))) {
      return false;
    }

    const diagLevel = severityOrder[diagnostic.severity] ?? 2;
    const minLevel = severityOrder[minSeverity] ?? 2;
    return diagLevel <= minLevel;
  });
}
