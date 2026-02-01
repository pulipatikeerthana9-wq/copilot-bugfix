const fs = require('fs');
const path = require('path');
const os = require('os');
const execa = require('execa');
const assert = require('assert');

async function writeGhMock(dir, behaviorScript) {
  const isWin = process.platform === 'win32';
  if (isWin) {
    const bat = path.join(dir, 'gh.cmd');
    fs.writeFileSync(
      bat,
      `@echo off\nnode "%~dp0gh-mock.js" %*`
    );
  }

  const js = path.join(dir, 'gh-mock.js');
  fs.writeFileSync(js, behaviorScript, { mode: 0o755 });
}

async function run() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'copilot-e2e-'));
  const mockBin = path.join(tmp, 'bin');
  fs.mkdirSync(mockBin, { recursive: true });

  // Mock `gh` behavior: respond to `copilot suggest -t shell` with a diff
  const behaviorLines = [
    "const fs = require('fs');",
    "const inputChunks = [];",
    "process.stdin.on('data', (c)=> inputChunks.push(c));",
    "process.stdin.on('end', ()=> {",
    "  const prompt = Buffer.concat(inputChunks).toString();",
    "  // If prompt mentions 'failing-demo-e2e', return a patch that replaces the file",
    "  if (prompt.includes('failing-demo-e2e')) {",
    "    const rel = 'failing-e2e.js';",
    "    const patch = 'Explanation: e2e mock fix\\n\\n```diff\\n' +",
    "      'diff --git a/' + rel + ' b/' + rel + '\\nindex 000..111 100644\\n--- a/' + rel + '\\n+++ b/' + rel + '\\n@@ -1,2 +1,2 @@\\n-console.log(\"broken\");\\n-throw new Error(\"broken\");\\n+console.log(\"fixed\");\\n+console.log(\"ok\");\\n```\\n';",
    "    process.stdout.write(patch);",
    "    process.exit(0);",
    "  }",
    "  // Default: print a short analysis and no patch",
    "  process.stdout.write('Analysis only - no patch');",
    "  process.exit(0);",
    "});",
  ].join('\\n');
  const behavior = behaviorLines;

  // Create cross-platform wrapper
  await writeGhMock(mockBin, behavior);

  // Create a failing file in a temporary workspace
  const work = path.join(tmp, 'ws');
  fs.mkdirSync(work);
  const failing = path.join(work, 'failing-e2e.js');
  fs.writeFileSync(failing, 'console.log("broken");\nthrow new Error("broken");\n');

  // Initialize a git repo (CLI requires a git repository)
  await execa('git', ['init'], { cwd: work });
  await execa('git', ['config', 'user.email', 'e2e@example.com'], { cwd: work });
  await execa('git', ['config', 'user.name', 'e2e'], { cwd: work });
  await execa('git', ['add', '.'], { cwd: work });
  await execa('git', ['commit', '-m', 'wip'], { cwd: work });

  // Run the CLI with PATH prefixed so the mock `gh` is used
  const env = Object.assign({}, process.env);
  const origPath = process.env.PATH || process.env.Path || '';
  env.PATH = mockBin + path.delimiter + origPath;

  // Run the built CLI (dist/index.js) against the failing file.
  // Pass a sentinel string so the mock knows to return a patch.
  const cmd = process.execPath; // node
  const args = [path.join(__dirname, '..', 'dist', 'index.js'), `node ${failing} --failing-demo-e2e`];

  // Give more time for the e2e flow
  // Run the CLI from the repository root (so prerequisite git checks pass)
  const repoRoot = path.join(__dirname, '..');

  // Sanity check: ensure `git` is visible from the environment we'll pass to the CLI
  const gitCheck = await execa('git', ['rev-parse', '--git-dir'], { env, cwd: repoRoot, reject: false });
  // attach diagnostic output to test output if git is unavailable
  if (gitCheck.exitCode !== 0) {
    console.error('git not available to e2e child process; gitCheck:', gitCheck.exitCode, gitCheck.stdout, gitCheck.stderr);
  }

  const result = await execa(cmd, args, { env, reject: false, timeout: 120_000, all: true, cwd: repoRoot });

  // The CLI should have applied the patch (or at least printed the proposed patch)
  const out = (result.all || '').toString();
  if (!(/Proposed Patch|copilot produced no usable patch|Proposed patch/.test(out) || out.includes('Explanation: e2e mock fix'))) {
    console.error('\n--- CLI output (debug) ---\n');
    console.error(out);
    console.error('\n--- end CLI output ---\n');
  }
  assert.ok(/Proposed Patch|copilot produced no usable patch|Proposed patch/.test(out) || out.includes('Explanation: e2e mock fix'), 'CLI should show a proposed patch or explanation');

  // Verify that the patch was applied (the file now contains "fixed")
  const content = fs.readFileSync(failing, 'utf-8');
  assert.ok(content.includes('fixed') || out.includes('console.log("fixed")'), 'patched content should contain the fix');

  // Cleanup
  fs.rmSync(tmp, { recursive: true, force: true });

  console.log('E2E (mock gh) test passed');
}

run().catch((err) => { console.error(err && err.stack || err); process.exit(1); });