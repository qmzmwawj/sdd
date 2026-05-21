import path from 'node:path';
import chalk from 'chalk';
import ora from 'ora';
import {
  DOC_DIRS,
  VERSIONED_DOC_DIRS,
} from './config.js';
import { ensureSddConfig } from './project-config.js';
import { ensureMemoryDirs } from './memory/index.js';
import { getSddCommandContents } from './templates/commands.js';
import { CommandAdapterRegistry } from './command-generation/registry.js';
import { generateCommands } from './command-generation/generator.js';
import {
  resolveInitTools,
  type ResolveInitToolsResult,
} from './shared/resolve-init-tools.js';
import { FileSystemUtils } from '../utils/file-system.js';

export interface InitOptions {
  tools?: string;
  projectName?: string;
}

export class SddInitCommand {
  async execute(targetPath: string, options: InitOptions = {}): Promise<void> {
    const projectRoot = await this.resolveProjectRoot(targetPath, options);
    const defaultProjectName = path.basename(projectRoot);
    const spinner = ora('Initializing SDD project...').start();

    await FileSystemUtils.createDirectory(projectRoot);
    await ensureSddConfig(projectRoot);
    await ensureMemoryDirs(projectRoot);
    await this.createDocsStructure(projectRoot);
    const resolvedTools = await resolveInitTools(projectRoot, options.tools);
    await this.generateToolCommands(projectRoot, resolvedTools.tools);

    spinner.succeed('SDD project initialized');
    this.printSummary(projectRoot, targetPath, defaultProjectName, options, resolvedTools);
  }

  private async resolveProjectRoot(targetPath: string, options: InitOptions): Promise<string> {
    const basePath = path.resolve(targetPath);
    if (options.projectName) {
      return path.join(basePath, options.projectName);
    }

    if (await this.hasDocsStructure(basePath)) {
      return basePath;
    }

    return path.join(basePath, 'sdd-demo');
  }

  private async hasDocsStructure(projectRoot: string): Promise<boolean> {
    const docsDir = path.join(projectRoot, 'docs');
    if (!(await FileSystemUtils.directoryExists(docsDir))) {
      return false;
    }

    return DOC_DIRS.some((dir) => FileSystemUtils.existsSync(path.join(docsDir, dir)));
  }

  private async createDocsStructure(projectRoot: string): Promise<void> {
    for (const dir of DOC_DIRS) {
      const docDir = path.join(projectRoot, 'docs', dir);
      await FileSystemUtils.createDirectory(docDir);

      const readmePath = path.join(docDir, 'readme.md');
      if (!(await FileSystemUtils.fileExists(readmePath))) {
        await FileSystemUtils.writeFile(readmePath, this.defaultReadme(dir));
      }
    }

    for (const dir of VERSIONED_DOC_DIRS) {
      await FileSystemUtils.createDirectory(path.join(projectRoot, 'docs', dir, 'v1'));
    }
  }

  private async generateToolCommands(projectRoot: string, toolsArg: string): Promise<void> {
    const toolIds = toolsArg === 'all'
      ? CommandAdapterRegistry.getAll().map((adapter) => adapter.toolId)
      : toolsArg.split(',').map((item) => item.trim()).filter(Boolean);

    const commandContents = getSddCommandContents();

    for (const toolId of toolIds) {
      const adapter = CommandAdapterRegistry.get(toolId);
      if (!adapter) {
        continue;
      }

      const commands = generateCommands(commandContents, adapter);
      for (const command of commands) {
        await FileSystemUtils.writeFile(
          path.join(projectRoot, command.path),
          command.fileContent
        );
      }
    }
  }

  private defaultReadme(dir: string): string {
    return [
      `# ${dir}`,
      '',
      'This directory is managed by SDD.',
      '',
      '- Keep versioned documents under `v1`, `v2`, `v3` and later directories.',
      '- Update this README after confirmed document changes.',
      '',
    ].join('\n');
  }

  private printSummary(
    projectRoot: string,
    targetPath: string,
    defaultProjectName: string,
    options: InitOptions,
    resolvedTools: ResolveInitToolsResult
  ): void {
    const commandPaths = resolvedTools.tools === 'all'
      ? ['.cursor/commands/sdd-*.md', '.claude/commands/sdd-*.md']
      : resolvedTools.tools
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
        .map((toolId) => {
          if (toolId === 'claude') {
            return '.claude/commands/sdd-*.md';
          }
          return '.cursor/commands/sdd-*.md';
        });

    console.log();
    console.log(chalk.bold('SDD Setup Complete'));
    console.log(`Project root: ${projectRoot}`);
    console.log(`Commands: ${commandPaths.join(', ')}`);
    if (resolvedTools.hint) {
      console.log(chalk.yellow(resolvedTools.hint));
    }
    console.log();
    console.log(chalk.bold('Init parameters'));
    console.log(`  path: input=${targetPath}, default=., effective=${projectRoot}`);
    console.log(`  projectName: input=${this.formatParamValue(options.projectName)}, default=${defaultProjectName}, effective=${path.basename(projectRoot)}`);
    console.log(`  tools: input=${this.formatParamValue(options.tools)}, detected=${resolvedTools.source}, effective=${resolvedTools.tools}`);
  }

  private formatParamValue(value: string | undefined): string {
    return value === undefined ? '<not provided>' : value;
  }
}
