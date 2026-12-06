export type DiffLine = { type: "same" | "add" | "del"; text: string };
export type DiffRow = DiffLine | { type: "skip"; count: number };

const MAX_CELLS = 6_000_000;

const splitLines = (text: string) => text === "" ? [] : text.replace(/\n$/, "").split("\n");

/** Line diff. Common start and end are trimmed first, so typical edits stay cheap. */
export function diffLines(before: string, after: string): DiffLine[] {
  const a = splitLines(before);
  const b = splitLines(after);
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) { endA--; endB--; }

  const head = a.slice(0, start).map((text): DiffLine => ({ type: "same", text }));
  const tail = a.slice(endA).map((text): DiffLine => ({ type: "same", text }));
  const x = a.slice(start, endA);
  const y = b.slice(start, endB);
  const width = y.length + 1;
  if ((x.length + 1) * width > MAX_CELLS) {
    return [...head, ...x.map((text): DiffLine => ({ type: "del", text })), ...y.map((text): DiffLine => ({ type: "add", text })), ...tail];
  }

  const lengths = new Uint32Array((x.length + 1) * width);
  for (let i = x.length - 1; i >= 0; i--) {
    for (let j = y.length - 1; j >= 0; j--) {
      lengths[i * width + j] = x[i] === y[j] ? lengths[(i + 1) * width + j + 1] + 1 : Math.max(lengths[(i + 1) * width + j], lengths[i * width + j + 1]);
    }
  }
  const middle: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < x.length && j < y.length) {
    if (x[i] === y[j]) { middle.push({ type: "same", text: x[i] }); i++; j++; }
    else if (lengths[(i + 1) * width + j] >= lengths[i * width + j + 1]) middle.push({ type: "del", text: x[i++] });
    else middle.push({ type: "add", text: y[j++] });
  }
  while (i < x.length) middle.push({ type: "del", text: x[i++] });
  while (j < y.length) middle.push({ type: "add", text: y[j++] });
  return [...head, ...middle, ...tail];
}

/** Keeps changed lines and a little context; long unchanged stretches become one "skip" row. */
export function collapseDiff(lines: DiffLine[], context = 3): DiffRow[] {
  const keep = lines.map(() => false);
  lines.forEach((line, index) => {
    if (line.type === "same") return;
    for (let k = Math.max(0, index - context); k <= Math.min(lines.length - 1, index + context); k++) keep[k] = true;
  });
  const rows: DiffRow[] = [];
  let hidden = 0;
  lines.forEach((line, index) => {
    if (keep[index]) {
      if (hidden) { rows.push({ type: "skip", count: hidden }); hidden = 0; }
      rows.push(line);
    } else hidden++;
  });
  if (hidden) rows.push({ type: "skip", count: hidden });
  return rows;
}

export function countChanges(lines: DiffLine[]): { added: number; removed: number } {
  return { added: lines.filter((line) => line.type === "add").length, removed: lines.filter((line) => line.type === "del").length };
}
