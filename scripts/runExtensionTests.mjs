import { runTests } from '@vscode/test-electron';
import { resolve } from 'node:path';

const extensionDevelopmentPath = resolve(import.meta.dirname, '..');
const extensionTestsPath = resolve(extensionDevelopmentPath, 'tests', 'suite');

const code = await runTests({ extensionDevelopmentPath, extensionTestsPath });
process.exitCode = code;
