import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { detectToolsFromDirectories, detectToolsFromProcess, resolveInitTools, } from './resolve-init-tools.js';
const tempDirs = [];
async function createTempProject(dirs = []) {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'sdd-init-tools-'));
    tempDirs.push(root);
    for (const dir of dirs) {
        await fs.mkdir(path.join(root, dir), { recursive: true });
    }
    return root;
}
afterEach(async () => {
    await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});
describe('detectToolsFromDirectories', () => {
    it('detects cursor when .cursor exists', async () => {
        const root = await createTempProject(['.cursor']);
        await expect(detectToolsFromDirectories(root)).resolves.toEqual(['cursor']);
    });
    it('detects claude when .claude exists', async () => {
        const root = await createTempProject(['.claude']);
        await expect(detectToolsFromDirectories(root)).resolves.toEqual(['claude']);
    });
    it('detects both tools when both directories exist', async () => {
        const root = await createTempProject(['.cursor', '.claude']);
        await expect(detectToolsFromDirectories(root)).resolves.toEqual(['cursor', 'claude']);
    });
});
describe('detectToolsFromProcess', () => {
    it('detects cursor from process output', () => {
        const output = 'Cursor /Applications/Cursor.app/Contents/MacOS/Cursor';
        expect(detectToolsFromProcess(output)).toEqual(['cursor']);
    });
    it('detects claude from command line paths', () => {
        const output = '2.1.0 node /Users/me/.local/share/claude/versions/2.1.0';
        expect(detectToolsFromProcess(output)).toEqual(['claude']);
    });
    it('detects both tools from process output', () => {
        const output = [
            'Cursor /Applications/Cursor.app/Contents/MacOS/Cursor',
            'claude node /Users/me/.local/share/claude/versions/2.1.0',
        ].join('\n');
        expect(detectToolsFromProcess(output)).toEqual(['cursor', 'claude']);
    });
});
describe('resolveInitTools', () => {
    it('uses explicit user tools without detection', async () => {
        const root = await createTempProject();
        await expect(resolveInitTools(root, 'claude')).resolves.toEqual({
            tools: 'claude',
            source: 'user',
        });
    });
    it('prefers directory detection over process detection', async () => {
        const root = await createTempProject(['.claude']);
        await expect(resolveInitTools(root)).resolves.toEqual({
            tools: 'claude',
            source: 'directory',
        });
    });
    it('falls back to process detection when directories are missing', async () => {
        const root = await createTempProject();
        await expect(resolveInitTools(root, undefined, {
            detectDirectories: async () => [],
            detectProcess: () => ['cursor'],
        })).resolves.toEqual({
            tools: 'cursor',
            source: 'process',
        });
    });
    it('defaults to cursor with hint when nothing is detected', async () => {
        const root = await createTempProject();
        await expect(resolveInitTools(root, undefined, {
            detectDirectories: async () => [],
            detectProcess: () => [],
        })).resolves.toMatchObject({
            tools: 'cursor',
            source: 'default',
            hint: expect.stringContaining('sdd init --tools'),
        });
    });
});
//# sourceMappingURL=resolve-init-tools.test.js.map