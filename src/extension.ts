import * as vscode from 'vscode';
import { spawn } from 'node:child_process';
import * as path from 'node:path';

let output: vscode.OutputChannel;
let diagnostics: vscode.DiagnosticCollection;

interface ProcessResult {
  code: number;
  stdout: string;
  stderr: string;
}

export function activate(context: vscode.ExtensionContext): void {
  output = vscode.window.createOutputChannel('JVAV');
  diagnostics = vscode.languages.createDiagnosticCollection('jvav');
  context.subscriptions.push(output, diagnostics);

  context.subscriptions.push(
    vscode.commands.registerCommand('jvav.runFile', () => runCurrentFile()),
    vscode.commands.registerCommand('jvav.diagnostics', () => runDiagnostics(true)),
    vscode.commands.registerCommand('jvc.init', () => runJvcInWorkspace(['init', '--json'])),
    vscode.commands.registerCommand('jvc.addCommentAtCursor', () => addCommentAtCursor()),
    vscode.commands.registerCommand('jvc.openWebUI', () => openWebUI()),
  );

  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument((document) => {
      if (document.languageId === 'jvav') {
        void runDiagnostics(false, document);
      }
    }),
  );

  context.subscriptions.push(
    vscode.languages.registerHoverProvider('jvav', {
      provideHover(document, position) {
        const found = diagnostics.get(document.uri)?.find((item) => item.range.contains(position));
        if (!found) return undefined;
        const markdown = new vscode.MarkdownString();
        markdown.appendMarkdown(`**${found.code ?? 'JVAV'}**\n\n${found.message}`);
        return new vscode.Hover(markdown, found.range);
      },
    }),
  );
}

export function deactivate(): void {
  diagnostics?.dispose();
  output?.dispose();
}

function config<T>(section: string, key: string, fallback: T): T {
  return vscode.workspace.getConfiguration(section).get<T>(key, fallback);
}

function workspaceRoot(document?: vscode.TextDocument): string {
  if (document) {
    const folder = vscode.workspace.getWorkspaceFolder(document.uri);
    if (folder) return folder.uri.fsPath;
  }
  return vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? process.cwd();
}

function quoteWindowsArg(value: string): string {
  if (!/[\s"&|<>^]/.test(value)) return value;
  return `"${value.replace(/"/g, '\\"')}"`;
}

function runProcess(command: string, args: string[], cwd: string): Promise<ProcessResult> {
  return new Promise((resolve, reject) => {
    const env = { ...process.env, PYTHONIOENCODING: 'utf-8' };
    const isWindows = process.platform === 'win32';
    const child = isWindows
      ? spawn(process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c',
          [quoteWindowsArg(command), ...args.map(quoteWindowsArg)].join(' ')], {
          cwd, env, windowsHide: true,
        })
      : spawn(command, args, { cwd, env, windowsHide: true });

    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk.toString('utf8'); });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString('utf8'); });
    child.on('error', reject);
    child.on('close', (code) => resolve({ code: code ?? 1, stdout, stderr }));
  });
}

async function runCurrentFile(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    void vscode.window.showWarningMessage('Open a .jvav file first.');
    return;
  }
  await editor.document.save();
  const file = editor.document.uri.fsPath;
  const cwd = workspaceRoot(editor.document);
  output.clear();
  output.show(true);
  output.appendLine(`> ${config('jvav', 'executable', 'jvav')} -f ${file}`);
  try {
    const result = await runProcess(config('jvav', 'executable', 'jvav'), ['-f', file], cwd);
    if (result.stdout) output.append(result.stdout);
    if (result.stderr) output.append(result.stderr);
    output.appendLine(`\n[exit ${result.code}]`);
    if (result.code !== 0) {
      void vscode.window.showErrorMessage(`JVAV exited with code ${result.code}.`);
    }
  } catch (error) {
    output.appendLine(String(error));
    void vscode.window.showErrorMessage(`JVAV failed: ${String(error)}`);
  }
}

async function runDiagnostics(show: boolean, document?: vscode.TextDocument): Promise<void> {
  const active = document ?? vscode.window.activeTextEditor?.document;
  if (!active || active.languageId !== 'jvav') {
    if (show) void vscode.window.showWarningMessage('Open a .jvav file first.');
    return;
  }
  await active.save();
  const file = active.uri.fsPath;
  const cwd = workspaceRoot(active);
  let result: ProcessResult | undefined;
  try {
    result = await runProcess(
      config('jvav', 'executable', 'jvav'),
      ['-f', file, '--diagnostics', 'json'],
      cwd,
    );
    if (result.stderr) output.append(result.stderr);
    const parsed = JSON.parse(result.stdout.trim());
    if (parsed.ok) {
      diagnostics.delete(active.uri);
      if (show) void vscode.window.showInformationMessage('JVAV diagnostics: no issues.');
      return;
    }
    const error = parsed.error ?? {};
    const line = Math.max(0, (error.line ?? 1) - 1);
    const column = Math.max(0, (error.column ?? 1) - 1);
    const range = new vscode.Range(line, column, line, column + 1);
    const glyph = error.glyph ? `\n\n${error.glyph.char} ${error.glyph.analogy}` : '';
    const item = new vscode.Diagnostic(
      range,
      `${error.code ?? 'E_RUNTIME'}: ${error.message ?? 'JVAV error'}${glyph}`,
      error.severity === 'warning' ? vscode.DiagnosticSeverity.Warning : vscode.DiagnosticSeverity.Error,
    );
    item.source = 'jvav';
    item.code = error.code;
    diagnostics.set(active.uri, [item]);
    if (show) void vscode.window.showErrorMessage(`${error.code ?? 'JVAV'}: ${error.message ?? 'error'}`);
  } catch (error) {
    output.appendLine(`[diagnostics] ${String(error)}\n${resultText(error)}`);
    if (result?.stdout) output.appendLine(result.stdout);
    if (show) void vscode.window.showErrorMessage(`JVAV diagnostics failed: ${String(error)}`);
  }
}

function resultText(error: unknown): string {
  return error instanceof Error ? error.stack ?? error.message : String(error);
}

async function runJvcInWorkspace(args: string[]): Promise<void> {
  const cwd = workspaceRoot();
  try {
    const result = await runProcess(config('jvc', 'executable', 'jvc'), args, cwd);
    if (result.stdout) output.append(result.stdout);
    if (result.stderr) output.append(result.stderr);
    if (result.code === 0) {
      void vscode.window.showInformationMessage('JVC command completed.');
    } else {
      void vscode.window.showErrorMessage(`JVC exited with code ${result.code}.`);
    }
  } catch (error) {
    void vscode.window.showErrorMessage(`JVC failed: ${String(error)}`);
  }
}

async function addCommentAtCursor(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    void vscode.window.showWarningMessage('Open a file first.');
    return;
  }
  const root = workspaceRoot(editor.document);
  const relative = path.relative(root, editor.document.uri.fsPath).split(path.sep).join('/');
  const line = editor.selection.active.line + 1;
  const message = await vscode.window.showInputBox({
    prompt: `Comment on ${relative}:${line}`,
    placeHolder: 'Comment text',
  });
  if (!message) return;
  const author = config('jvc', 'author', 'vscode-user');
  await runJvcInWorkspace([
    'add', '--line', `${relative}:${line}`, '--message', message, '--author', author, '--json',
  ]);
}

function openWebUI(): void {
  const cwd = workspaceRoot();
  const port = config('jvc', 'webPort', 8765);
  const terminal = vscode.window.createTerminal({ name: 'JVC WebUI', cwd });
  terminal.show(true);
  terminal.sendText(`${config('jvc', 'executable', 'jvc')} web --port ${port}`);
  setTimeout(() => {
    void vscode.env.openExternal(vscode.Uri.parse(`http://127.0.0.1:${port}/`));
  }, 1000);
}
