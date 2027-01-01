/**
 * lib/testResults.js — the test results shown in the hero.
 *
 * A dated snapshot of one CI run on `main`, updated by hand. A build can't show
 * its own results: CI and the deployment start from the same merge. When you
 * update it, copy every number, the date, and the link from the same run.
 */
export const TEST_RESULTS = {
  date: "1 Jan 2027",
  url: "https://github.com/amiraar/portfolio-nara/actions/runs/53079863849",
  rows: [
    { label: "Unit tests", value: "234 passed, 1 skipped" },
    { label: "Browser tests", value: "227 passed, 1 skipped" },
    { label: "Production dependency audit", value: "0 vulnerabilities" },
    { label: "Secret scan", value: "No leaks found" },
  ],
};
