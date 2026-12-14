export type TokenType =
  | 'comment'
  | 'string'
  | 'constant.numeric'
  | 'constant.language'
  | 'keyword.control'
  | 'keyword.other'
  | 'support.function'
  | 'entity.name.function'
  | 'entity.name.class'
  | 'variable'
  | 'keyword.operator'
  | 'punctuation'
  | 'invalid'
  | 'plain';

export interface Token {
  type: TokenType;
  value: string;
  /** UTF-16 code unit offset, inclusive. */
  start: number;
  /** UTF-16 code unit offset, exclusive. */
  end: number;
}

export interface Position {
  /** Zero-based line. */
  line: number;
  /** Zero-based UTF-16 character offset within the line. */
  character: number;
}

export interface HighlightResult {
  html: string;
  tokens: Token[];
  lines: number;
  languageId: string;
}
