import { DARIJA_GOLD_SET, evaluateLanguageDetection } from "../lib/ai/eval/darija.js";

const report = evaluateLanguageDetection();

console.log(
  `Darija evaluation: ${report.correct}/${report.total} (${(report.accuracy * 100).toFixed(1)}%)`,
);
for (const [label, stats] of Object.entries(report.byLabel)) {
  console.log(`- ${label}: ${stats.correct}/${stats.total}`);
}
if (report.confusions.length > 0) {
  console.log("Confusions:");
  for (const confusion of report.confusions) {
    console.log(`- ${confusion.expected} -> ${confusion.predicted}: ${confusion.count}`);
  }
}
if (report.failures.length > 0) {
  console.log("Failures:");
  for (const failure of report.failures) {
    console.log(`- ${failure.id} (${failure.expected} -> ${failure.predicted})`);
  }
}
console.log(`Gold set size: ${DARIJA_GOLD_SET.length}`);

if (!report.passed) {
  console.error(
    `FAIL: accuracy ${report.accuracy} is below the ${report.threshold} threshold`,
  );
  process.exitCode = 1;
} else {
  console.log("PASS");
}
