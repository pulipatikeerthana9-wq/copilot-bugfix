const assert = require('assert');
const { CopilotClient } = require('../dist/copilotClient');

function run() {
  const client = new CopilotClient();

  // Multiple fenced diffs in one output — should pick the first valid diff block
  const multiFenced = "Analysis text\n```diff\ndiff --git a/foo.js b/foo.js\nindex 111..222 100644\n--- a/foo.js\n+++ b/foo.js\n@@ -1 +1 @@\n-old\n+new\n```\nSome other text\n```diff\n@@ -10,1 +10,1 @@\n-old2\n+new2\n```\n";
  const parsed = client['parseCopilotResponse'](multiFenced);
  assert.ok(parsed.proposedPatch.includes('diff --git a/foo.js b/foo.js'), 'should extract the first fenced diff block');

  // Mixed-language fence (no "diff" after backticks) — still should be detected
  const mixedFence = "Explanation\n```\ndiff --git a/bar.js b/bar.js\n--- a/bar.js\n+++ b/bar.js\n@@ -1 +1 @@\n-old\n+new\n```\n";
  const parsed2 = client['parseCopilotResponse'](mixedFence);
  assert.ok(parsed2.proposedPatch.includes('diff --git a/bar.js b/bar.js'), 'should extract diff inside a non-diff fenced block');

  // Diff with no trailing blank line after hunk — should still parse
  const noTrailing = "Text\n@@ -1,1 +1,1 @@\n-oldLine\n+newLine";
  const parsed3 = client['parseCopilotResponse'](noTrailing);
  assert.ok(parsed3.proposedPatch.startsWith('@@'), 'should extract hunk even without trailing blank line');

  console.log('Edge-case parser tests passed');
}

run();
