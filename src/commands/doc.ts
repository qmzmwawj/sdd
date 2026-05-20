import path from 'node:path';
import { FileSystemUtils } from '../utils/file-system.js';
import { initSupervisor } from '../core/docs/supervisor.js';
import { generateDocPlaceholders } from '../core/docs/generate.js';
import { resolveLatestVersion } from '../core/docs/version.js';
import {
  rollbackLatestRenewInFile,
  rollbackRenewMarkersInDocs,
} from '../core/docs/rollback.js';
import { validateDocs } from '../core/validation/doc-validator.js';
import { ensureSddConfig } from '../core/project-config.js';

export async function runInitSupervisorCommand(
  projectRoot: string,
  mrdPath: string,
  options: { version?: string; next?: boolean }
): Promise<void> {
  const result = await initSupervisor({
    projectRoot,
    mrdPath,
    version: options.version,
    next: options.next,
  });

  console.log(`Supervisor generated: ${result.outputPath}`);
  console.log(`Version: ${result.version}`);
  console.log(`Stories parsed: ${result.stories.length}`);
}

export async function runDocGenerateCommand(
  projectRoot: string,
  options: { version?: string }
): Promise<void> {
  const outputs = await generateDocPlaceholders({
    projectRoot,
    version: options.version,
  });

  for (const output of outputs) {
    console.log(`${output.type}: ${output.path}`);
  }
}

export async function runDocVerifyCommand(
  projectRoot: string,
  options: { version?: string }
): Promise<void> {
  const version = options.version ?? await resolveLatestVersion(projectRoot);
  const issues = await validateDocs(projectRoot, options.version);
  if (issues.length === 0) {
    console.log('No SDD document structure issues found.');
    return;
  }

  const reportPath = await writeDocVerifyReport(projectRoot, version, issues);

  for (const issue of issues) {
    console.log(`[${issue.level}] ${issue.filePath}`);
    console.log(`  ${issue.message}`);
    console.log(`  建议：${issue.suggestion}`);
  }
  console.log(`Fix suggestions written: ${reportPath}`);
}

export async function runDocRollbackCommand(projectRoot: string, filePath?: string): Promise<void> {
  if (!filePath) {
    const results = await rollbackRenewMarkersInDocs({ projectRoot });
    if (results.length === 0) {
      console.log('No SDD renew markers found under docs/**/*.md.');
      return;
    }

    for (const result of results) {
      printRollbackResult(result);
    }
    return;
  }

  const result = await rollbackLatestRenewInFile(path.resolve(projectRoot, filePath));
  printRollbackResult(result);
}

function printRollbackResult(result: Awaited<ReturnType<typeof rollbackLatestRenewInFile>>): void {
  console.log(`Rollback applied: ${result.filePath}`);
  console.log(`Marker: #${result.markerId}`);
  console.log(`Restored characters: ${result.restoredCharacters}`);
  console.log(`Removed characters: ${result.removedCharacters}`);
}

async function writeDocVerifyReport(
  projectRoot: string,
  version: string,
  issues: Awaited<ReturnType<typeof validateDocs>>
): Promise<string> {
  const config = await ensureSddConfig(projectRoot);
  const date = new Date().toISOString().slice(0, 10);
  const reportPath = path.join(
    projectRoot,
    'docs',
    'fix',
    version,
    `fix-auto-${config.username}-${date}.md`
  );
  const content = [
    `# ${version} 文档校验修复建议`,
    '',
    '## 修订记录',
    '',
    '| 版本 | 日期 | 说明 |',
    '| --- | --- | --- |',
    `| ${version} | ${date} | 基于总控文档生成自动校验修复建议 |`,
    '',
    '## 问题清单',
    '',
    ...issues.map((issue, index) => [
      `### ${index + 1}. ${issue.level}`,
      '',
      `- 功能点：${path.relative(projectRoot, issue.filePath)}`,
      `- 不满足的条款：${issue.message}`,
      `- 优化方案：${issue.suggestion}`,
      '',
    ].join('\n')),
  ].join('\n');

  await FileSystemUtils.writeFile(reportPath, content);
  return reportPath;
}
