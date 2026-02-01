const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { CopilotClient } = require('../dist/copilotClient');
const { PatchApplier } = require('../dist/patchApplier');
const { TestRunner } = require('../dist/testRunner');

async function run() {
  const tmpDir = path.join(__dirname, 'tmp-integration');
  fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.mkdirSync(tmpDir, { recursive: true });

  const badFileRel = path.join('test', 'tmp-integration', 'bad.js');
  const badFile = path.join(tmpDir, 'bad.js');

  // Write a file that fails when run
  fs.writeFileSync(badFile, 'console.log("before");\nthrow new Error("broken");\n');

  const runner = new TestRunner();

  // Sanity: test should fail before applying patch
  const before = await runner.runTest(`node ${badFile}`);
  assert.ok(before.failed, 'precondition: the test file must fail');

  // Simulate Copilot output that fixes the file (unified diff)
  const simulatedCopilotOutput = "Explanation: fixes broken test\n\n```diff\ndiff --git a/" + badFileRel + " b/" + badFileRel + "\nindex 0000000..1111111 100644\n--- a/" + badFileRel + "\n+++ b/" + badFileRel + "\n@@ -1,2 +1,2 @@\n-console.log(\"before\");\n-throw new Error(\"broken\");\n+console.log(\"before\");\n+console.log(\"fixed\");\n```\n";

  const client = new CopilotClient();
  const parsed = client['parseCopilotResponse'](simulatedCopilotOutput);
  assert.ok(parsed.proposedPatch.includes(badFileRel), 'parser should extract patch for our file');

  const applier = new PatchApplier();
  const manual = await applier.applyPatchManually(parsed.proposedPatch);
  assert.ok(manual.applied, `manual apply failed: ${manual.error || ''}`);

  // After applying the patch the test should pass
  const after = await runner.runTest(`node ${badFile}`);
  assert.ok(!after.failed, 'the patched file should pass when executed');

  // Cleanup
  fs.rmSync(tmpDir, { recursive: true, force: true });

  console.log('Integration flow test passed');
}

run().catch((err) => { console.error(err); process.exit(1); });
