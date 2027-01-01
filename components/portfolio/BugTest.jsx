/** The Playwright test for a bug, under a line that opens it. @param {{ code: string, open?: boolean }} props */
export default function BugTest({ code, open }) {
  return (
    <details open={open} className="mt-2">
      <summary className="cursor-pointer py-1 font-semibold underline underline-offset-4">
        The Playwright test that catches it
      </summary>
      {/* tabIndex: long lines scroll sideways, so the block must be reachable by keyboard */}
      <pre tabIndex={0} className="ground-ink mt-2 overflow-x-auto rounded-[10px] p-4 font-mono text-sm">
        <code>{code}</code>
      </pre>
    </details>
  );
}
