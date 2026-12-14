const path = require('node:path');
const assert = require('node:assert');
const vscode = require('vscode');

async function run() {
  const fixture = path.resolve(__dirname, '..', '..', 'fixtures', 'highlighting', 'keywords.jvav');
  const document = await vscode.workspace.openTextDocument(fixture);
  await vscode.window.showTextDocument(document);
  assert.equal(document.languageId, 'jvav');

  const extension = vscode.extensions.all.find((item) => item.packageJSON.name === 'jvav-vscode');
  assert.ok(extension, 'development extension was not loaded');
  if (!extension.isActive) {
    await extension.activate();
  }
  console.log('extension:', extension.id, 'active:', extension.isActive);

  const commands = await vscode.commands.getCommands(true);
  for (const command of [
    'jvav.runFile',
    'jvav.diagnostics',
    'jvc.init',
    'jvc.addCommentAtCursor',
    'jvc.openWebUI',
  ]) {
    assert.ok(commands.includes(command), `${command} is not registered`);
  }
}

exports.run = run;
