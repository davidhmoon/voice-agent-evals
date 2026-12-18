// The pass or fail mark. It uses a word as well as a color. A grade that only a
// person can give has no result until someone labels it.
export function PassMark({ passed }: { passed: boolean | null }) {
  if (passed === null) return <span className="mark waiting">Not labeled</span>;
  return <span className={passed ? "mark pass" : "mark fail"}>{passed ? "✓ Pass" : "✗ Fail"}</span>;
}
