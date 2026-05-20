import path from 'node:path';
import { Command } from 'commander';
import ora from 'ora';
import { createRequire } from 'node:module';
import { runConfigCommand } from '../commands/config.js';
import { runInitCommand } from '../commands/init.js';
import { DEFAULT_CONFIG } from '../core/config.js';
import {
  runDocGenerateCommand,
  runDocRollbackCommand,
  runDocVerifyCommand,
  runInitSupervisorCommand,
} from '../commands/doc.js';
import { printCodeCommandNotice } from '../commands/code.js';
import { printTestCommandNotice } from '../commands/test.js';

const require = createRequire(import.meta.url);
const { version } = require('../../package.json') as { version: string };

const program = new Command();

function parseBoolean(value: string): boolean {
  if (value === 'true') return true;
  if (value === 'false') return false;
  throw new Error(`Invalid boolean value: ${value}. Use true or false.`);
}

function formatParamValue(value: unknown): string {
  return value === undefined ? '<not provided>' : String(value);
}

function printConfigParameterSummary(
  options: {
    username?: string;
    memory?: boolean;
    debug?: boolean;
    backendTech?: string;
    frontendTech?: string;
  },
  config: {
    username: string;
    memory: boolean;
    debug: boolean;
    backendTech: string;
    frontendTech: string;
  }
): void {
  console.log('Config parameters:');
  console.log(`  username: input=${formatParamValue(options.username)}, default=${DEFAULT_CONFIG.username}, effective=${config.username}`);
  console.log(`  memory: input=${formatParamValue(options.memory)}, default=${DEFAULT_CONFIG.memory}, effective=${config.memory}`);
  console.log(`  debug: input=${formatParamValue(options.debug)}, default=${DEFAULT_CONFIG.debug}, effective=${config.debug}`);
  console.log(`  backendTech: input=${formatParamValue(options.backendTech)}, default=${DEFAULT_CONFIG.backendTech}, effective=${config.backendTech}`);
  console.log(`  frontendTech: input=${formatParamValue(options.frontendTech)}, default=${DEFAULT_CONFIG.frontendTech}, effective=${config.frontendTech}`);
}

program
  .name('sdd')
  .description('OpenSpec-style document-driven SDD framework')
  .version(version);

program
  .command('init [path]')
  .description('Initialize SDD in a project')
  .option('--tools <tools>', 'AI tools to configure: cursor or all', 'cursor')
  .option('--project-name <name>', 'Project name')
  .action(async (targetPath = '.', options) => {
    try {
      await runInitCommand(targetPath, options);
    } catch (error) {
      ora().fail(`Error: ${(error as Error).message}`);
      process.exitCode = 1;
    }
  });

program
  .command('config')
  .description('Update root config.md')
  .option('--username <username>', 'User name for SDD records')
  .option('--memory <boolean>', 'Record user instruction history', parseBoolean)
  .option('--debug <boolean>', 'Output process details', parseBoolean)
  .option('--backend-tech <tech>', 'Backend technology stack')
  .option('--frontend-tech <tech>', 'Frontend technology stack')
  .action(async (options) => {
    try {
      const config = await runConfigCommand(process.cwd(), options);
      console.log(`Config updated: ${path.join(process.cwd(), 'config.md')}`);
      printConfigParameterSummary(options, config);
      console.log(JSON.stringify(config, null, 2));
    } catch (error) {
      ora().fail(`Error: ${(error as Error).message}`);
      process.exitCode = 1;
    }
  });

const supervisor = program
  .command('supervisor')
  .description('Supervisor document commands');

supervisor
  .command('init <mrd>')
  .description('Generate supervisor prompt from MRD')
  .option('--version <version>', 'Target version, such as v1')
  .option('--next', 'Use next version based on docs/supervisor')
  .action(async (mrd: string, options) => {
    try {
      await runInitSupervisorCommand(process.cwd(), mrd, options);
    } catch (error) {
      ora().fail(`Error: ${(error as Error).message}`);
      process.exitCode = 1;
    }
  });

const docs = program
  .command('docs')
  .description('SDD document commands');

docs
  .command('generate')
  .description('Generate placeholder PRD, architecture, design and changelog documents')
  .option('--version <version>', 'Target version')
  .action(async (options) => {
    try {
      await runDocGenerateCommand(process.cwd(), options);
    } catch (error) {
      ora().fail(`Error: ${(error as Error).message}`);
      process.exitCode = 1;
    }
  });

docs
  .command('verify')
  .description('Verify SDD document structure')
  .option('--version <version>', 'Target version')
  .action(async (options) => {
    try {
      await runDocVerifyCommand(process.cwd(), options);
    } catch (error) {
      ora().fail(`Error: ${(error as Error).message}`);
      process.exitCode = 1;
    }
  });

docs
  .command('rollback [file]')
  .description('Rollback renew markers in a document, or all docs when file is omitted')
  .action(async (filePath?: string) => {
    try {
      await runDocRollbackCommand(process.cwd(), filePath);
    } catch (error) {
      ora().fail(`Error: ${(error as Error).message}`);
      process.exitCode = 1;
    }
  });

const code = program
  .command('code')
  .description('SDD code generation command notices');

code.command('all').action(() => printCodeCommandNotice('all'));
code.command('func-only').action(() => printCodeCommandNotice('func-only'));
code.command('test-only').action(() => printCodeCommandNotice('test-only'));

program
  .command('test')
  .description('SDD test execution command notice')
  .action(() => printTestCommandNotice());

program.parse();
