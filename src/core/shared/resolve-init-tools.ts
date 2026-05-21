import { execSync } from 'node:child_process';
import path from 'node:path';
import { FileSystemUtils } from '../../utils/file-system.js';

export type InitToolsSource = 'user' | 'directory' | 'process' | 'default';

export interface ResolveInitToolsResult {
  tools: string;
  source: InitToolsSource;
  hint?: string;
}

const CURSOR_PROCESS_PATTERNS = [/cursor/i, /Cursor\.app/i, /\.cursor\//i];
const CLAUDE_PROCESS_PATTERNS = [
  /claude/i,
  /\.local\/share\/claude/i,
  /claude-code/i,
  /@anthropic-ai\/claude-code/i,
];

function joinToolIds(toolIds: string[]): string {
  return toolIds.join(',');
}

export async function detectToolsFromDirectories(projectRoot: string): Promise<string[]> {
  const detected: string[] = [];

  if (await FileSystemUtils.directoryExists(path.join(projectRoot, '.cursor'))) {
    detected.push('cursor');
  }

  if (await FileSystemUtils.directoryExists(path.join(projectRoot, '.claude'))) {
    detected.push('claude');
  }

  return detected;
}

function readProcessListing(): string {
  if (process.platform === 'win32') {
    return execSync('tasklist', { encoding: 'utf-8', timeout: 3000 });
  }

  return execSync('ps -eo comm=,args=', { encoding: 'utf-8', timeout: 3000 });
}

function lineMatchesPatterns(line: string, patterns: RegExp[]): boolean {
  return patterns.some((pattern) => pattern.test(line));
}

export function detectToolsFromProcess(processOutput?: string): string[] {
  let output = processOutput;

  if (output === undefined) {
    try {
      output = readProcessListing();
    } catch {
      return [];
    }
  }

  const detected: string[] = [];
  const hasCursor = output.split('\n').some((line) => lineMatchesPatterns(line, CURSOR_PROCESS_PATTERNS));
  const hasClaude = output.split('\n').some((line) => lineMatchesPatterns(line, CLAUDE_PROCESS_PATTERNS));

  if (hasCursor) {
    detected.push('cursor');
  }

  if (hasClaude) {
    detected.push('claude');
  }

  return detected;
}

const DEFAULT_TOOLS_HINT =
  'No AI tool detected. Defaulting to cursor. Use `sdd init --tools claude` or `sdd init --tools cursor,claude` to override.';

export interface ResolveInitToolsDeps {
  detectDirectories?: (projectRoot: string) => Promise<string[]>;
  detectProcess?: () => string[];
}

export async function resolveInitTools(
  projectRoot: string,
  userTools?: string,
  deps: ResolveInitToolsDeps = {}
): Promise<ResolveInitToolsResult> {
  const detectDirectories = deps.detectDirectories ?? detectToolsFromDirectories;
  const detectProcess = deps.detectProcess ?? detectToolsFromProcess;

  const trimmedUserTools = userTools?.trim();
  if (trimmedUserTools) {
    return { tools: trimmedUserTools, source: 'user' };
  }

  const directoryTools = await detectDirectories(projectRoot);
  if (directoryTools.length > 0) {
    return {
      tools: joinToolIds(directoryTools),
      source: 'directory',
    };
  }

  const processTools = detectProcess();
  if (processTools.length > 0) {
    return {
      tools: joinToolIds(processTools),
      source: 'process',
    };
  }

  return {
    tools: 'cursor',
    source: 'default',
    hint: DEFAULT_TOOLS_HINT,
  };
}
