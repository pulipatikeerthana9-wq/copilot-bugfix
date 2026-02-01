Repo for my GitHub Copilot CLI Challenge project: `copilot-bugfix`.

# 🤖 copilot-bugfix

[![CI](https://github.com/pulipatikeerthana9-wq/codebase-guide/actions/workflows/ci.yml/badge.svg)](https://github.com/pulipatikeerthana9-wq/codebase-guide/actions/workflows/ci.yml)

AI-powered test fixer that turns failing tests into pull requests using **GitHub Copilot CLI**.

## What it does

`copilot-bugfix` automates the tedious process of debugging and fixing failing tests:

1. **Runs your tests** and captures failure details
2. **Analyzes the failure** using GitHub Copilot CLI's AI capabilities
3. **Proposes a patch** based on root cause analysis
4. **Applies the fix** (with your confirmation)
5. **Verifies the fix** by re-running tests
6. **Creates a PR** with detailed context (optional)

All in one command, with a beautiful step-by-step terminal UX.

## How it uses GitHub Copilot CLI

This tool leverages GitHub Copilot CLI in innovative ways:

- **Context-aware analysis**: Sends failure details, stack traces, git diffs, and relevant source files to Copilot for comprehensive understanding
- **Root cause identification**: Uses Copilot's AI to explain why the test is failing
- **Patch generation**: Asks Copilot to generate a unified diff patch to fix the issue
- **Commit message generation**: Uses Copilot to create meaningful conventional commit messages
- **PR descriptions**: Generates well-formatted PR bodies with failure context and fix explanation

## Installation

### Prerequisites

1. **Node.js** (>= 16.0.0)
2. **Git** (any recent version)
3. **GitHub CLI** (`gh`) - [Install here](https://cli.github.com/)
4. **GitHub Copilot CLI extension**:
   ```bash
   gh extension install github/gh-copilot
   ```

### Install copilot-bugfix

```bash
# Clone the repository
git clone https://github.com/yourusername/copilot-bugfix.git
cd copilot-bugfix

# Install dependencies
npm install

# Build the project
npm run build

# Link globally (makes 'copilot-bugfix' available everywhere)
npm link

# Verify installation
copilot-bugfix
```

## Usage

### Basic Usage

```bash
copilot-bugfix "npm test"
```

### Examples

```bash
# JavaScript/TypeScript projects
copilot-bugfix "npm test"
copilot-bugfix "jest src/auth.test.js"
copilot-bugfix "npm test -- --grep UserService"

# Python projects
copilot-bugfix "pytest tests/test_payments.py"
copilot-bugfix "pytest tests/test_payments.py::test_refund"

# Other test frameworks
copilot-bugfix "go test ./..."
copilot-bugfix "cargo test"
copilot-bugfix "mvn test"
```

## Workflow Example

Here's what a typical session looks like:

```bash
$ copilot-bugfix "npm test"

🤖 copilot-bugfix
AI-powered test fixer using GitHub Copilot CLI

📝 Step 1: Running tests...

❌ Tests failed
   Exit code: 1
   Duration: 1234ms

Failure Summary:
  Failed tests:
    - FAIL src/auth.test.js
  Error messages:
    TypeError: Cannot read property 'username' of undefined

📦 Step 2: Building context...

✓ Context bundle prepared
   3 relevant files
   2 files from stack trace

🤖 Step 3: Analyzing failure with Copilot...

✓ Copilot analysis complete

💡 Root Cause Analysis:

The error occurs because the user object is undefined when trying 
to access the 'username' property. This happens in the authenticate 
function when no user is found in the database.

Recommended fix: Add a null check before accessing user properties.

🔧 Step 4: Proposed patch:

──────────────────────────────────────────────────────────
diff --git a/src/auth.js b/src/auth.js
index abc123..def456 100644
--- a/src/auth.js
+++ b/src/auth.js
@@ -10,6 +10,10 @@
 function authenticate(credentials) {
   const user = findUser(credentials.email);
+  
+  if (!user) {
+    throw new Error('User not found');
+  }
   
   if (user.username === credentials.username) {
──────────────────────────────────────────────────────────

? What would you like to do?
❯ Apply patch
  Skip / Cancel

⚙️  Applying patch...

✓ Patch applied successfully
   Modified 1 file(s)
     - src/auth.js

🧪 Step 5: Re-running tests...

✅ Tests now passing!

? Would you like to create a branch and PR? Yes

🚀 Step 6: Creating PR...

✓ Branch created: copilot-bugfix/auth-user-undefined-123456
✓ Changes committed
   Message: fix: add null check for user authentication

? Push branch and create PR on GitHub? Yes

✓ Branch pushed
✓ Pull request created!

🎉 Success! PR URL: https://github.com/user/repo/pull/42
```

## Features

### ✨ Intelligent Context Building

- Captures complete test output (stdout/stderr)
- Extracts stack traces and error messages
- Identifies relevant source files from stack trace
- Includes recent git commits and uncommitted changes
- Sends focused, relevant context to Copilot

### 🎨 Beautiful Terminal UX

- Clear step-by-step progress
- Color-coded output (errors in red, success in green)
- Spinners for long-running operations
- Interactive prompts for user decisions
- Colored diff display for proposed patches

### 🔧 Smart Patch Application

- Uses `git apply` for clean integration
- Fallback to `patch` command if needed
- Manual application as last resort
- Validates patches before applying
- Tracks which files were modified

### 🚀 Seamless Git/GitHub Integration

- Creates descriptive branch names automatically
- Generates conventional commit messages via Copilot
- Creates comprehensive PR descriptions
- Includes failure context and fix explanation
- Links to relevant files and changes

### 🛡️ Safety First

- Always asks for confirmation before applying patches
- Re-runs tests to verify fixes work
- No automatic commits without user approval
- Clear rollback instructions if fixes don't work

## Project Structure

```
copilot-bugfix/
├── src/
│   ├── index.ts           # CLI entry point and main workflow
│   ├── testRunner.ts      # Test execution and output capture
│   ├── contextBuilder.ts  # Context collection for Copilot
│   ├── copilotClient.ts   # GitHub Copilot CLI wrapper
│   ├── patchApplier.ts    # Patch display and application
│   ├── gitClient.ts       # Git operations and PR creation
│   └── types.ts           # TypeScript type definitions
├── package.json           # Dependencies and scripts
├── tsconfig.json          # TypeScript configuration
└── README.md             # This file
```

## Architecture

The tool follows clean architecture principles with clear separation of concerns:

- **CLI Layer** (`index.ts`): User interface and workflow orchestration
- **Test Runner**: Executes tests and parses failures
- **Context Builder**: Collects relevant information for AI analysis
- **Copilot Client**: Interfaces with GitHub Copilot CLI
- **Patch Applier**: Displays and applies code changes
- **Git Client**: Handles version control and PR operations

## Configuration

Currently, `copilot-bugfix` works out of the box with sensible defaults. Future versions may support configuration files.

## Troubleshooting

### "GitHub Copilot CLI not found"

```bash
gh extension install github/gh-copilot
```

### "Not in a git repository"

```bash
git init
git remote add origin <your-repo-url>
```

### "Failed to apply patch"

The tool will show you the patch and you can apply it manually:

```bash
# Review what changed
git diff

# Revert if needed
git checkout .
```

### "Tests still failing after fix"

Sometimes Copilot's first suggestion needs adjustment:

1. Review the applied changes: `git diff`
2. Manually refine the fix
3. Re-run tests
4. Commit when ready

## Future Work

This is an MVP focused on the core workflow. Planned enhancements:

### 🎯 Additional Modes

- **Refactor mode**: `copilot-bugfix refactor <file>` - Ask Copilot to improve code quality
- **Document mode**: `copilot-bugfix document <file>` - Generate documentation
- **Optimize mode**: `copilot-bugfix optimize <file>` - Performance improvements
- **Security mode**: `copilot-bugfix security` - Find and fix security issues

### 🔧 Enhanced Features

- Configuration file support (`.copilot-bugfix.json`)
- Custom prompt templates
- Multiple fix attempts with ranking
- Interactive file selection
- Support for multiple test commands
- Watch mode (auto-fix on test failures)
- Team collaboration features
- Fix history and learning

### 🎨 Better UX

- Web dashboard for fix history
- VSCode extension integration
- Real-time streaming of Copilot analysis
- Diff preview in browser
- One-click rollback
- Fix confidence scoring

### 🔌 Integrations

- CI/CD pipeline integration
- Slack/Discord notifications
- Issue tracker linking
- Code review workflow
- Analytics and reporting

## Contributing

Contributions are welcome! Areas that need help:

- Better error message parsing for different test frameworks
- Support for more programming languages
- Improved patch application logic
- Better Copilot prompt engineering
- Documentation and examples

## License

MIT License - see LICENSE file for details

## Credits

Built for the **GitHub Copilot CLI Challenge** on DEV.to

Powered by:
- [GitHub Copilot CLI](https://githubnext.com/projects/copilot-cli/)
- [GitHub CLI](https://cli.github.com/)
- [TypeScript](https://www.typescriptlang.org/)

## Support

- 🐛 [Report a bug](https://github.com/yourusername/copilot-bugfix/issues)
- 💡 [Request a feature](https://github.com/yourusername/copilot-bugfix/issues)
- 💬 [Discussions](https://github.com/yourusername/copilot-bugfix/discussions)

---

**Made with ❤️ and 🤖 AI**#   c o p i l o t - b u g f i x 
 
 
