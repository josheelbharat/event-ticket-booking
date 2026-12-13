/** Makes user text safe to use inside a RegExp, so "." or "*" are matched literally. */
export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
