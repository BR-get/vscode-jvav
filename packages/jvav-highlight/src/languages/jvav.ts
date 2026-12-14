import { tokens } from './tokens.generated.js';

export const JVAV_CONTROL = new Set<string>(tokens.control);
export const JVAV_OTHER = new Set<string>(tokens.other);
export const JVAV_BOOLEANS = new Set<string>(tokens.booleans);
export const JVAV_OPERATORS = new Set<string>(tokens.operators);
export const JVAV_BUILTINS = new Set<string>(tokens.builtins);
