// The pass or fail mark. It uses a word as well as a color.
export function PassMark({ passed }: { passed: boolean }) {
  return <span className={passed ? "mark pass" : "mark fail"}>{passed ? "✓ Pass" : "✗ Fail"}</span>;
}
