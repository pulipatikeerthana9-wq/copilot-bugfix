/**
 * Patch Applier - shows diff and applies patches to working tree
 */

import execa from 'execa';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';
import chalk from 'chalk';
import { PatchResult } from './types';

export class PatchApplier {
  /**
   * Display a colored diff in the terminal
   */
  displayDiff(patch: string): void {
    const lines = patch.split('\n');

    console.log('\n' + chalk.bold('Proposed Patch:'));
    console.log(chalk.gray('─'.repeat(60)));

    for (const line of lines) {
      if (line.startsWith('diff --git')) {
        console.log(chalk.bold.white(line));
      } else if (line.startsWith('---') || line.startsWith('+++')) {
        console.log(chalk.bold.cyan(line));
      } else if (line.startsWith('+') && !line.startsWith('+++')) {
        console.log(chalk.green(line));
      } else if (line.startsWith('-') && !line.startsWith('---')) {
        console.log(chalk.red(line));
      } else if (line.startsWith('@@')) {
        console.log(chalk.magenta(line));
      } else {
        console.log(chalk.gray(line));
      }
    }

    console.log(chalk.gray('─'.repeat(60)) + '\n');
  }

  /**
   * Apply a patch to the working tree using git apply
   */
  async applyPatch(patch: string): Promise<PatchResult> {
    try {
      // Write patch to temporary file
      const tempPatchFile = path.join(
        os.tmpdir(),
        `copilot-patch-${Date.now()}.patch`
      );
      await fs.writeFile(tempPatchFile, patch, 'utf-8');

      // Try git apply first (works with git repos)
      const gitResult = await execa('git', ['apply', '--check', tempPatchFile], {
        reject: false,
      });

      if (gitResult.exitCode === 0) {
        // Patch is valid, apply it
        const applyResult = await execa('git', ['apply', tempPatchFile], {
          reject: false,
        });

        // Clean up temp file
        await fs.unlink(tempPatchFile).catch(() => {});

        if (applyResult.exitCode === 0) {
          const filesModified = await this.extractModifiedFiles(patch);
          return {
            applied: true,
            filesModified,
          };
        } else {
          return {
            applied: false,
            filesModified: [],
            error: `Git apply failed: ${applyResult.stderr}`,
          };
        }
      } else {
        // Try regular patch command as fallback (Unix). On Windows this may not exist.
        try {
          const patchResult = await execa('patch', ['-p1', '-i', tempPatchFile], {
            reject: false,
          });

          // Clean up temp file
          await fs.unlink(tempPatchFile).catch(() => {});

          if (patchResult.exitCode === 0) {
            const filesModified = await this.extractModifiedFiles(patch);
            return {
              applied: true,
              filesModified,
            };
          }

          // If patch command failed, fall through to manual application below
        } catch (err) {
          // patch command not available or errored; we'll try manual application next
        }

        // As a robust fallback (Windows, missing 'patch', or external tools failing)
        // attempt manual application using the built-in parser + editor.
        try {
          const manual = await this.applyPatchManually(patch);
          if (manual.applied) {
            // Clean up temp file (in case it still exists)
            await fs.unlink(tempPatchFile).catch(() => {});
            return manual;
          }

          // If manual application didn't apply, return the manual error
          return {
            applied: false,
            filesModified: manual.filesModified || [],
            error:
              manual.error ||
              'Neither git apply nor patch worked, and manual application failed',
          };
        } catch (manualErr: any) {
          return {
            applied: false,
            filesModified: [],
            error:
              `Patch application failed: ${String(manualErr && manualErr.message) || String(manualErr)}.\n` +
              "On Windows you can install 'patch' (GnuWin32) or run this tool in WSL.\n" +
              "Alternatively run: git apply /path/to/patch or use the manual patch shown above.",
          };
        }
      }
    } catch (error: any) {
      return {
        applied: false,
        filesModified: [],
        error: error.message || 'Unknown error applying patch',
      };
    }
  }

  /**
   * Extract list of modified files from a patch
   */
  private async extractModifiedFiles(patch: string): Promise<string[]> {
    const files = new Set<string>();
    const lines = patch.split('\n');

    for (const line of lines) {
      if (line.startsWith('diff --git')) {
        // Extract file path from "diff --git a/path b/path"
        const match = line.match(/b\/(.+)$/);
        if (match) {
          files.add(match[1]);
        }
      } else if (line.startsWith('---') || line.startsWith('+++')) {
        // Extract from --- a/path or +++ b/path
        const match = line.match(/[ab]\/(.+)$/);
        if (match) {
          files.add(match[1]);
        }
      }
    }

    return Array.from(files);
  }

  /**
   * Apply patch manually by parsing and modifying files
   * Fallback when git apply and patch command are not available
   */
  async applyPatchManually(patch: string): Promise<PatchResult> {
    try {
      const patches = this.parsePatch(patch);
      const filesModified: string[] = [];

      for (const filePatch of patches) {
        try {
          await this.applyFilePatch(filePatch);
          filesModified.push(filePatch.filePath);
        } catch (error: any) {
          return {
            applied: false,
            filesModified,
            error: `Failed to patch ${filePatch.filePath}: ${error.message}`,
          };
        }
      }

      return {
        applied: true,
        filesModified,
      };
    } catch (error: any) {
      return {
        applied: false,
        filesModified: [],
        error: error.message || 'Manual patch application failed',
      };
    }
  }

  /**
   * Parse unified diff format into structured patches
   */
  private parsePatch(patch: string): Array<{
    filePath: string;
    hunks: Array<{ oldStart: number; newStart: number; lines: string[] }>;
  }> {
    const patches: Array<{
      filePath: string;
      hunks: Array<{ oldStart: number; newStart: number; lines: string[] }>;
    }> = [];

    const lines = patch.split('\n');
    let currentFile: string | null = null;
    let currentHunk: { oldStart: number; newStart: number; lines: string[] } | null = null;
    let currentPatch: any = null;

    for (const line of lines) {
      if (line.startsWith('diff --git')) {
        // Save previous patch
        if (currentPatch && currentHunk) {
          currentPatch.hunks.push(currentHunk);
        }
        if (currentPatch) {
          patches.push(currentPatch);
        }

        // Start new patch
        const match = line.match(/b\/(.+)$/);
        currentFile = match ? match[1] : null;
        currentPatch = currentFile ? { filePath: currentFile, hunks: [] } : null;
        currentHunk = null;
      } else if (line.startsWith('@@')) {
        // Save previous hunk
        if (currentHunk && currentPatch) {
          currentPatch.hunks.push(currentHunk);
        }

        // Parse hunk header: @@ -oldStart,oldCount +newStart,newCount @@
        const match = line.match(/@@ -(\d+),?\d* \+(\d+),?\d* @@/);
        if (match) {
          currentHunk = {
            oldStart: parseInt(match[1], 10),
            newStart: parseInt(match[2], 10),
            lines: [],
          };
        }
      } else if (currentHunk && (line.startsWith('+') || line.startsWith('-') || line.startsWith(' '))) {
        currentHunk.lines.push(line);
      }
    }

    // Save last hunk and patch
    if (currentHunk && currentPatch) {
      currentPatch.hunks.push(currentHunk);
    }
    if (currentPatch) {
      patches.push(currentPatch);
    }

    return patches;
  }

  /**
   * Apply a single file patch
   */
  private async applyFilePatch(filePatch: {
    filePath: string;
    hunks: Array<{ oldStart: number; newStart: number; lines: string[] }>;
  }): Promise<void> {
    const filePath = path.resolve(filePatch.filePath);
    const content = await fs.readFile(filePath, 'utf-8');
    const lines = content.split('\n');

    // Apply hunks in reverse order (to maintain line numbers)
    for (const hunk of filePatch.hunks.reverse()) {
      const startLine = hunk.oldStart - 1; // Convert to 0-indexed

      // Extract changes
      const newLines: string[] = [];
      let deleteCount = 0;

      for (const line of hunk.lines) {
        if (line.startsWith('+')) {
          newLines.push(line.substring(1));
        } else if (line.startsWith('-')) {
          deleteCount++;
        } else {
          newLines.push(line.substring(1));
        }
      }

      // Apply changes
      lines.splice(startLine, deleteCount, ...newLines);
    }

    // Write modified content back
    await fs.writeFile(filePath, lines.join('\n'), 'utf-8');
  }
}