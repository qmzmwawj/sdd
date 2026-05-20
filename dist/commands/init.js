import { SddInitCommand } from '../core/init.js';
export async function runInitCommand(targetPath, options) {
    await new SddInitCommand().execute(targetPath, options);
}
//# sourceMappingURL=init.js.map