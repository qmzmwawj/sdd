import { execSync } from 'node:child_process';
import path from 'node:path';
import { FileSystemUtils } from '../../utils/file-system.js';
const CURSOR_PROCESS_PATTERNS = [/cursor/i, /Cursor\.app/i, /\.cursor\//i];
const CLAUDE_PROCESS_PATTERNS = [
    /claude/i,
    /\.local\/share\/claude/i,
    /claude-code/i,
    /@anthropic-ai\/claude-code/i,
];
function joinToolIds(toolIds) {
    return toolIds.join(',');
}
export async function detectToolsFromDirectories(projectRoot) {
    const detected = [];
    if (await FileSystemUtils.directoryExists(path.join(projectRoot, '.cursor'))) {
        detected.push('cursor');
    }
    if (await FileSystemUtils.directoryExists(path.join(projectRoot, '.claude'))) {
        detected.push('claude');
    }
    return detected;
}
function readProcessListing() {
    if (process.platform === 'win32') {
        return execSync('tasklist', { encoding: 'utf-8', timeout: 3000 });
    }
    return execSync('ps -eo comm=,args=', { encoding: 'utf-8', timeout: 3000 });
}
function lineMatchesPatterns(line, patterns) {
    return patterns.some((pattern) => pattern.test(line));
}
export function detectToolsFromProcess(processOutput) {
    let output = processOutput;
    if (output === undefined) {
        try {
            output = readProcessListing();
        }
        catch {
            return [];
        }
    }
    const detected = [];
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
const DEFAULT_TOOLS_HINT = 'No AI tool detected. Defaulting to cursor. Use `sdd init --tools claude` or `sdd init --tools cursor,claude` to override.';
export async function resolveInitTools(projectRoot, userTools, deps = {}) {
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
//# sourceMappingURL=resolve-init-tools.js.map