import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));

const SUITES = [
  'phase4_gemini.test.mjs',
  'phase5_coach.test.mjs',
  'phase6_resume.test.mjs',
  'phase7_analytics.test.mjs',
  'phase8_gamification.test.mjs',
  'phase9_features.test.mjs',
  'phase10_regression.test.mjs',
];

for (const file of SUITES) {
  console.log(`\n=== Running ${file} ===`);
  execFileSync(process.execPath, [join(testsDir, file)], { stdio: 'inherit' });
}

console.log(`\nALL ${SUITES.length} CAREERQUEST TEST SUITES PASSED.`);
