import { collapseDiff, countChanges, diffLines } from "./codeDiff";

/** Before and after of one file: removed lines in red, added lines in green. */
export default function DiffView({ before, after }: { before: string | null; after: string }) {
  const lines = diffLines(before ?? "", after);
  const { added, removed } = countChanges(lines);
  const rows = before === null ? lines : collapseDiff(lines);
  return <div className="diff">
    <div className="diff-summary">{before === null ? "New file" : "Changed"} · +{added} −{removed}</div>
    <pre className="diff-body">{rows.map((row, index) => row.type === "skip"
      ? <span className="diff-line skip" key={index}>… {row.count} unchanged line(s)</span>
      : <span className={"diff-line " + row.type} key={index}>{row.type === "add" ? "+ " : row.type === "del" ? "− " : "  "}{row.text}{"\n"}</span>)}</pre>
  </div>;
}
