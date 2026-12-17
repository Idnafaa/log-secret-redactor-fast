// Log secret redactor: mask API keys, then emails, then card numbers,
// in that order, leaving every other byte exactly as it was.
//
// The work is done on a latin1 view of the file. Every character the
// three patterns can match is ASCII, and latin1 maps bytes to code
// points one-to-one, so non-ASCII bytes ride through untouched and the
// output is byte-identical apart from the replacements. It also keeps
// the string one-byte, which the scanners below like.
//
// Keys and cards use the brief's regular expressions directly; they
// scan a megabyte in a few milliseconds. The email pattern is the
// expensive one as a regex: its local-part class makes the engine
// retry at almost every character of every long word, looking for an
// '@' that usually is not there. So emails are masked by hand instead,
// anchored on the '@' signs that actually exist. The hand scan is an
// exact equivalent of
//   replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[EMAIL]')
//   - the local part is the maximal run of local characters ending at
//     the '@' (the regex tries the earliest start in that run first,
//     and it succeeds whenever any start in the run would);
//   - the domain is the maximal run of domain characters after the
//     '@', split at the rightmost dot followed by at least two
//     letters (the greedy domain class gives back as little as it
//     can, and the closing letter run is taken whole, so a@b.co1
//     masks to [EMAIL]1);
//   - the first '@' that yields a match gives the leftmost match, and
//     scanning resumes right after it, so matches never overlap.
// That equivalence is fuzz-tested against the regex (see README).

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const KEY_PATTERN = /(?:sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g;
const CARD_PATTERN = /\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b/g;

// Character classes for the email scan, as lookup tables. Code points
// above 255 (impossible in a latin1 string) read as undefined, which
// is not 1, so they stop a run just as the regex classes would.
const LOCAL_CHAR = new Uint8Array(256);
const DOMAIN_CHAR = new Uint8Array(256);
const LETTER = new Uint8Array(256);
for (let code = 0; code < 256; code++) {
  const alnum = (code >= 48 && code <= 57) || (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
  LOCAL_CHAR[code] = alnum || code === 46 || code === 95 || code === 37 || code === 43 || code === 45 ? 1 : 0;
  DOMAIN_CHAR[code] = alnum || code === 46 || code === 45 ? 1 : 0;
  LETTER[code] = (code >= 65 && code <= 90) || (code >= 97 && code <= 122) ? 1 : 0;
}

function maskEmails(text) {
  const length = text.length;
  let pieces = null;
  let copiedUpTo = 0;
  let searchFrom = 0;
  for (;;) {
    const at = text.indexOf('@', searchFrom);
    if (at < 0) break;
    let start = at;
    while (start > searchFrom && LOCAL_CHAR[text.charCodeAt(start - 1)] === 1) start--;
    if (start === at) {
      searchFrom = at + 1;
      continue;
    }
    let domainEnd = at + 1;
    while (domainEnd < length && DOMAIN_CHAR[text.charCodeAt(domainEnd)] === 1) domainEnd++;
    let matchEnd = -1;
    for (let dot = domainEnd - 1; dot > at + 1; dot--) {
      if (text.charCodeAt(dot) !== 46) continue;
      let tail = dot + 1;
      while (tail < domainEnd && LETTER[text.charCodeAt(tail)] === 1) tail++;
      if (tail - dot >= 3) {
        matchEnd = tail;
        break;
      }
    }
    if (matchEnd < 0) {
      searchFrom = at + 1;
      continue;
    }
    if (pieces === null) pieces = [];
    pieces.push(text.slice(copiedUpTo, start), '[EMAIL]');
    copiedUpTo = matchEnd;
    searchFrom = matchEnd;
  }
  if (pieces === null) return text;
  pieces.push(text.slice(copiedUpTo));
  return pieces.join('');
}

function redact(text) {
  const withoutKeys = text.replace(KEY_PATTERN, '[KEY]');
  const withoutEmails = maskEmails(withoutKeys);
  return withoutEmails.replace(CARD_PATTERN, '[CARD]');
}

// Grading hands over one file in /input and expects the answer in
// /output under the same id. With no /input (the brief's sample check
// pipes standard input), fall back to stdin -> stdout.
let inputName = null;
try {
  inputName = readdirSync('/input').find((name) => name.endsWith('.in')) ?? null;
} catch {
  inputName = null;
}
if (inputName !== null) {
  const raw = readFileSync(`/input/${inputName}`, 'latin1');
  writeFileSync(`/output/${inputName.replace(/\.in$/, '.out')}`, redact(raw), 'latin1');
} else {
  const raw = readFileSync(0, 'latin1');
  writeFileSync(1, redact(raw), 'latin1');
}
