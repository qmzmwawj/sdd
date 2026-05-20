export const SDD_DIR_NAME = 'sdd';
export const DEFAULT_SCHEMA = 'sdd-doc-driven';

export const DEFAULT_CONFIG = {
  username: 'AI',
  memory: false,
  debug: true,
  schema: DEFAULT_SCHEMA,
  backendTech: 'Spring Boot + MyBatis',
  frontendTech: 'Vue + ElementUI',
} as const;

export const DEFAULT_BACKEND_TECH = DEFAULT_CONFIG.backendTech;
export const DEFAULT_FRONTEND_TECH = DEFAULT_CONFIG.frontendTech;

export const DOC_DIRS = [
  'architecture',
  'changelog',
  'common',
  'design',
  'fix',
  'integration',
  'iterations',
  'prd',
  'supervisor',
] as const;

export const VERSIONED_DOC_DIRS = DOC_DIRS.filter((dir) => dir !== 'common');

export const MEMORY_DIRS = [
  'history',
  'confirm',
  'reclaim',
] as const;

export interface AiToolOption {
  name: string;
  value: string;
  skillsDir?: string;
}

export const AI_TOOLS: AiToolOption[] = [
  { name: 'Cursor', value: 'cursor', skillsDir: '.cursor' },
  { name: 'Claude Code', value: 'claude', skillsDir: '.claude' },
  { name: 'Codex', value: 'codex', skillsDir: '.codex' },
];
