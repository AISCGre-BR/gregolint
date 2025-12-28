#!/usr/bin/env node

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

import { lintGabcText, type LintSeverity } from './lint';

type OutputFormat = 'text' | 'json';

type CliOptions = {
  minSeverity: LintSeverity;
  ignoreCodes: string[];
  format: OutputFormat;
};

type JsonRange = {
  start: { line: number; character: number };
  end: { line: number; character: number };
};

type JsonDiagnostic = {
  file: string;
  severity: 'error' | 'warning' | 'info';
  code?: string;
  message: string;
  range: JsonRange;
  source: 'gregolint';
};

type JsonOutput = {
  tool: 'gregolint';
  diagnostics: JsonDiagnostic[];
  skipped: Array<{ file: string; reason: string }>;
  summary: {
    files: number;
    diagnostics: number;
    errors: number;
    warnings: number;
    info: number;
  };
};

function printHelp(exitCode = 0): never {
  const cmd = path.basename(process.argv[1] ?? 'gregolint');
  // Intentionally simple: only .gabc files
  process.stdout.write(
    [
      `Usage: ${cmd} [options] <file.gabc...>`,
      '',
      'Options:',
      '  --min-severity <error|warning|info>   Filter by minimum severity (default: info)',
      '  --ignore <code,code,...>              Ignore diagnostics by code',
      '  --format <text|json>                  Output format (default: text)',
      '  -h, --help                            Show this help',
      '',
      'Output (text):',
      '  <file>:<line>:<column>: <severity> <code?> <message>',
      '',
      'Output (json):',
      '  A single JSON object with diagnostics (LSP-like 0-based ranges).',
      ''
    ].join('\n')
  );
  process.exit(exitCode);
}

function parseArgs(argv: string[]): { options: CliOptions; files: string[] } {
  const options: CliOptions = {
    minSeverity: 'info',
    ignoreCodes: [],
    format: 'text'
  };

  const files: string[] = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];

    if (arg === '-h' || arg === '--help') {
      printHelp(0);
    }

    if (arg === '--min-severity') {
      const value = argv[++i];
      if (value !== 'error' && value !== 'warning' && value !== 'info') {
        process.stderr.write(`Invalid value for --min-severity: ${value ?? ''}\n`);
        printHelp(2);
      }
      options.minSeverity = value;
      continue;
    }

    if (arg === '--ignore') {
      const value = argv[++i] ?? '';
      options.ignoreCodes = value
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      continue;
    }

    if (arg === '--format') {
      const value = (argv[++i] ?? '') as OutputFormat;
      if (value !== 'text' && value !== 'json') {
        process.stderr.write(`Invalid value for --format: ${value}\n`);
        printHelp(2);
      }
      options.format = value;
      continue;
    }

    if (arg.startsWith('-')) {
      process.stderr.write(`Unknown option: ${arg}\n`);
      printHelp(2);
    }

    files.push(arg);
  }

  return { options, files };
}

function formatTextDiagnostic(file: string, diagnostic: { severity: string; message: string; code?: string; range: any }): string {
  const line = (diagnostic.range?.start?.line ?? 0) + 1;
  const col = (diagnostic.range?.start?.character ?? 0) + 1;
  const codePart = diagnostic.code ? ` ${diagnostic.code}` : '';
  return `${file}:${line}:${col}: ${diagnostic.severity}${codePart} ${diagnostic.message}`;
}

function toJsonDiagnostic(file: string, diagnostic: { severity: any; message: any; code?: any; range: any }): JsonDiagnostic {
  const safeRange: JsonRange = {
    start: {
      line: Number(diagnostic?.range?.start?.line ?? 0),
      character: Number(diagnostic?.range?.start?.character ?? 0)
    },
    end: {
      line: Number(diagnostic?.range?.end?.line ?? 0),
      character: Number(diagnostic?.range?.end?.character ?? 0)
    }
  };

  return {
    file,
    severity: diagnostic.severity,
    code: diagnostic.code ? String(diagnostic.code) : undefined,
    message: String(diagnostic.message ?? ''),
    range: safeRange,
    source: 'gregolint'
  };
}

async function main(): Promise<void> {
  const { options, files } = parseArgs(process.argv.slice(2));

  if (files.length === 0) {
    printHelp(2);
  }

  const skipped: Array<{ file: string; reason: string }> = [];
  const jsonDiagnostics: JsonDiagnostic[] = [];
  let hasError = false;
  let printedAny = false;
  let inputFiles = 0;
  let errorCount = 0;
  let warningCount = 0;
  let infoCount = 0;

  for (const file of files) {
    inputFiles++;

    if (!file.endsWith('.gabc')) {
      skipped.push({ file, reason: 'Not a .gabc file' });
      continue;
    }

    const absoluteFile = path.resolve(file);
    const text = await readFile(absoluteFile, 'utf8');
    const diagnostics = lintGabcText(text, {
      minSeverity: options.minSeverity,
      ignoreCodes: options.ignoreCodes
    });

    for (const d of diagnostics) {
      printedAny = true;
      if (options.format === 'text') {
        process.stdout.write(formatTextDiagnostic(absoluteFile, d) + '\n');
      } else {
        jsonDiagnostics.push(toJsonDiagnostic(absoluteFile, d));
      }
      if (d.severity === 'error') {
        hasError = true;
        errorCount++;
      } else if (d.severity === 'warning') {
        warningCount++;
      } else {
        infoCount++;
      }
    }
  }

  if (options.format === 'json') {
    const json: JsonOutput = {
      tool: 'gregolint',
      diagnostics: jsonDiagnostics,
      skipped,
      summary: {
        files: inputFiles,
        diagnostics: jsonDiagnostics.length,
        errors: errorCount,
        warnings: warningCount,
        info: infoCount
      }
    };

    process.stdout.write(JSON.stringify(json, null, 2) + '\n');
    process.exit(hasError ? 1 : 0);
  }

  if (!printedAny) {
    process.stdout.write('No issues found.\n');
  }

  if (skipped.length > 0) {
    for (const s of skipped) {
      process.stderr.write(`Skipped: ${s.file} (${s.reason})\n`);
    }
  }

  process.exit(hasError ? 1 : 0);
}

main().catch(err => {
  process.stderr.write(String(err?.stack ?? err) + '\n');
  process.exit(2);
});
