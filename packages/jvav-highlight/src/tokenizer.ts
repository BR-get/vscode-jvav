import type { HighlightResult, Token, TokenType } from './types.js';
import {
  JVAV_BOOLEANS,
  JVAV_BUILTINS,
  JVAV_CONTROL,
  JVAV_OPERATORS,
  JVAV_OTHER,
} from './languages/jvav.js';

const IDENTIFIER_START = /[\p{L}_]/u;
const IDENTIFIER_PART = /[\p{L}\p{N}_]/u;
const WHITESPACE = /\s/u;
const PUNCTUATION = new Set(['(', ')', '[', ']', '{', '}', ':', ',', '.', ';']);

function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9';
}

function isIdentifierStart(ch: string): boolean {
  return IDENTIFIER_START.test(ch);
}

function isIdentifierPart(ch: string): boolean {
  return IDENTIFIER_PART.test(ch);
}

function scanString(source: string, start: number): number {
  const quote = source[start];
  const triple = source.slice(start, start + 3) === quote.repeat(3);
  let i = start + (triple ? 3 : 1);
  while (i < source.length) {
    if (source[i] === '\\') {
      i += 2;
      continue;
    }
    if (triple) {
      if (source.slice(i, i + 3) === quote.repeat(3)) return i + 3;
      i++;
    } else {
      if (source[i] === quote) return i + 1;
      i++;
    }
  }
  return source.length;
}

function scanNumber(source: string, start: number): number {
  let i = start;
  if (source[i] === '0' && (source[i + 1] === 'x' || source[i + 1] === 'X')) {
    i += 2;
    while (i < source.length && /[0-9a-fA-F_]/.test(source[i])) i++;
    return i;
  }
  while (i < source.length && /[0-9_]/.test(source[i])) i++;
  if (source[i] === '.') {
    i++;
    while (i < source.length && /[0-9_]/.test(source[i])) i++;
  }
  if (source[i] === 'e' || source[i] === 'E') {
    i++;
    if (source[i] === '+' || source[i] === '-') i++;
    while (i < source.length && /[0-9_]/.test(source[i])) i++;
  }
  return i;
}

function push(tokens: Token[], type: TokenType, source: string, start: number, end: number): void {
  if (end > start) {
    tokens.push({ type, value: source.slice(start, end), start, end });
  }
}

/**
 * Tokenize JVAV source. Offsets are UTF-16 code units and intervals are
 * half-open: [start, end). Non-JVAV input falls back to one plain token.
 */
export function tokenize(source: string, languageId = 'jvav'): Token[] {
  if (languageId !== 'jvav') {
    return source.length ? [{ type: 'plain', value: source, start: 0, end: source.length }] : [];
  }

  const tokens: Token[] = [];
  let i = 0;
  let nextDefinition: 'entity.name.function' | 'entity.name.class' | null = null;

  while (i < source.length) {
    const ch = source[i];

    if (ch === '#') {
      let end = source.indexOf('\n', i);
      if (end < 0) end = source.length;
      push(tokens, 'comment', source, i, end);
      i = end;
      continue;
    }

    if (ch === '"' || ch === "'") {
      const end = scanString(source, i);
      push(tokens, 'string', source, i, end);
      i = end;
      continue;
    }

    if (WHITESPACE.test(ch)) {
      let end = i + 1;
      while (end < source.length && WHITESPACE.test(source[end])) end++;
      push(tokens, 'plain', source, i, end);
      i = end;
      continue;
    }

    if (isDigit(ch)) {
      const end = scanNumber(source, i);
      push(tokens, 'constant.numeric', source, i, end);
      i = end;
      continue;
    }

    if (isIdentifierStart(ch)) {
      let end = i + 1;
      while (end < source.length && isIdentifierPart(source[end])) end++;
      const value = source.slice(i, end);
      let type: TokenType;
      if (nextDefinition) {
        type = nextDefinition;
        nextDefinition = null;
      } else if (JVAV_BOOLEANS.has(value)) {
        type = 'constant.language';
      } else if (JVAV_CONTROL.has(value)) {
        type = 'keyword.control';
      } else if (JVAV_OTHER.has(value)) {
        type = 'keyword.other';
        if (value === 'def') nextDefinition = 'entity.name.function';
        if (value === 'class') nextDefinition = 'entity.name.class';
      } else if (JVAV_OPERATORS.has(value)) {
        type = 'keyword.operator';
      } else if (JVAV_BUILTINS.has(value)) {
        type = 'support.function';
      } else {
        type = 'variable';
      }
      push(tokens, type, source, i, end);
      i = end;
      continue;
    }

    let operator = '';
    for (const candidate of JVAV_OPERATORS) {
      if (candidate.length > operator.length && source.startsWith(candidate, i)) {
        operator = candidate;
      }
    }
    if (operator) {
      push(tokens, 'keyword.operator', source, i, i + operator.length);
      i += operator.length;
      continue;
    }

    if (PUNCTUATION.has(ch)) {
      push(tokens, 'punctuation', source, i, i + 1);
      i++;
      continue;
    }

    push(tokens, 'invalid', source, i, i + 1);
    i++;
  }

  return tokens;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      default: return '&#39;';
    }
  });
}

export function renderHtml(tokens: Token[]): string {
  return tokens.map((token) => {
    const safe = escapeHtml(token.value);
    if (token.type === 'plain') return safe;
    return `<span class="tok-${token.type.replace(/\./g, '-')}">${safe}</span>`;
  }).join('');
}

export function highlight(source: string, languageId = 'jvav'): HighlightResult {
  const tokens = tokenize(source, languageId);
  return {
    html: renderHtml(tokens),
    tokens,
    lines: source.length === 0 ? 1 : source.split(/\r\n|\r|\n/).length,
    languageId,
  };
}
