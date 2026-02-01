const assert = require('assert');
const { CopilotClient } = require('../dist/copilotClient');

async function run() {
  const client = new CopilotClient();

  // 1) Fenced diff containing a full unified diff
  const fencedDiff = "Some analysis text\n```diff\ndiff --git a/foo.js b/foo.js\nindex 111..222 100644\n--- a/foo.js\n+++ b/foo.js\n@@ -1,3 +1,3 @@\n-console.log('old');\n+console.log('new');\n```\n";

  const parsedA = client['parseCopilotResponse'](fencedDiff);
  assert.ok(parsedA.proposedPatch.includes("diff --git a/foo.js b/foo.js"), 'should extract diff --git from fenced block');
  assert.ok(parsedA.proposedPatch.includes("+console.log('new')") || parsedA.proposedPatch.includes("console.log('new')"), 'should include added line');

  // 2) Hunk-only output (no diff --git header)
  const hunkOnly = `Analysis\n@@ -10,2 +10,2 @@\n-oldLine();\n+newLine();\n`;
  const parsedB = client['parseCopilotResponse'](hunkOnly);
  assert.ok(parsedB.proposedPatch.startsWith('@@'), 'should extract hunk-only patch');
  assert.ok(parsedB.proposedPatch.includes('+newLine();'), 'should include added line from hunk');

  // 3) When there's no patch, proposedPatch should be empty
  const noPatch = 'Just an explanation, no patch here.';
  const parsedC = client['parseCopilotResponse'](noPatch);
  assert.ok(!parsedC.proposedPatch, 'should not find a patch when none present');

  console.log('All copilotClient parser tests passed');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
