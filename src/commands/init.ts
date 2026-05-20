import { SddInitCommand, type InitOptions } from '../core/init.js';

export async function runInitCommand(
  targetPath: string,
  options: InitOptions
): Promise<void> {
  await new SddInitCommand().execute(targetPath, options);
}
