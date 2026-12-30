'use strict';

/**
 * Find the smallest block of whole lines that turns one text into another.
 * Whole lines keep the edit independent of CRLF or LF line endings.
 */
function changedLines(before, after) {
  const from = before.split(/\r?\n/), to = after.split(/\r?\n/);
  const shortest = Math.min(from.length, to.length);
  let start = 0, tail = 0;
  while (start < shortest && from[start] === to[start]) start++;
  if (start === from.length && start === to.length) return null;
  while (tail < shortest - start && from[from.length - 1 - tail] === to[to.length - 1 - tail]) tail++;
  // Keep at least one line on both sides so the edit always has a line to replace.
  if (start === from.length - tail || start === to.length - tail) {
    if (start) start--;
    else tail--;
  }
  return {
    start,
    end: from.length - 1 - tail,
    text: to.slice(start, to.length - tail).join('\n'),
  };
}

module.exports = { changedLines };
