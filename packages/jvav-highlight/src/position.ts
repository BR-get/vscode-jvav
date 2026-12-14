import type { Position } from './types.js';

/**
 * Convert a UTF-16 code unit offset into a VSCode-style position.
 * Handles LF, CRLF, and lone CR. Offsets are clamped to [0, source.length].
 */
export function offsetToPosition(source: string, offset: number): Position {
  const target = Math.max(0, Math.min(source.length, offset));
  let line = 0;
  let character = 0;

  for (let i = 0; i < target; i++) {
    const ch = source.charCodeAt(i);
    if (ch === 13) {
      if (i + 1 < target && source.charCodeAt(i + 1) === 10) {
        i++;
      }
      line++;
      character = 0;
    } else if (ch === 10) {
      line++;
      character = 0;
    } else {
      character++;
    }
  }

  return { line, character };
}
