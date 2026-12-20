# JVAV for VS Code

JVAV language support for VS Code, plus thin integration with the JVC comment CLI.

## Features

- `.jvav` language registration and TextMate grammar
- Reversed keywords and built-in functions highlighted distinctly
- Language configuration: `#` comments, brackets, auto-closing, indentation
- Snippets: `jvcinit`, `jvcadd`, `jvclist`, `jvcweb`, `jvavrun`
- Commands:
  - `JVAV: Run Current File`
  - `JVAV: Run Diagnostics`
  - `JVC: Init`
  - `JVC: Comment at Cursor`
  - `JVC: Open Web UI`

Diagnostics use `jvav -f <file> --diagnostics json`. The CLI writes one JSON object to stdout and logs to stderr; the extension only parses the JSON.

## Requirements

- JVAV 27.9+ and JVC available on PATH, or configure `jvav.executable` / `jvc.executable`.
- JVAV 27.9 provides the structured `--diagnostics json` output used by this extension.
- Windows, Linux, or macOS.

## Development

```sh
npm install
npm run build
npm test
npm run package
```

The highlighter is an independent package under `packages/jvav-highlight` with ESM, CJS, and `.d.ts` outputs. It has no VS Code dependency.

Extension Host tests:

```sh
npm run build
npm run test:extension
```

## Configuration

| Setting | Default | Meaning |
|---|---|---|
| `jvav.executable` | `jvav` | JVAV runtime command |
| `jvc.executable` | `jvc` | JVC CLI command |
| `jvc.author` | `vscode-user` | Author for cursor comments |
| `jvc.webPort` | `8765` | Local JVC WebUI port |

## License

MIT + NO CLAUDE License (MITNC-1.0), SPDX `LicenseRef-MITNC-1.0`. See `LICENSE`.
