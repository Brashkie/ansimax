// A published build, fetched to compare this one against.
//
// Everything runs from inside the directory it writes to, so no path is ever
// passed on a command line: a user folder with a space in it needs no quoting,
// and a `tar` that reads `C:` as the name of a remote host is never shown one.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

/**
 * Run npm on whatever this is.
 *
 * On Windows npm is a `.cmd`, and since the fix for CVE-2024-27980 Node refuses
 * to start one without a shell (`spawnSync npm.cmd EINVAL`). Under `npm run` the
 * path of npm's own script is in the environment, and running that with this
 * same Node needs no launcher at all. Outside it, Windows gets the shell.
 */
const npm = (args, cwd) => {
  const script = process.env.npm_execpath;
  if (script && /\.c?js$/.test(script) && existsSync(script)) {
    return execFileSync(process.execPath, [script, ...args], { cwd, stdio: 'pipe' });
  }
  const windows = process.platform === 'win32';
  return execFileSync(windows ? 'npm.cmd' : 'npm', args, { cwd, stdio: 'pipe', shell: windows });
};

/** The directory of `ansimax@version`, or of the unpacked package it names. */
export const fetchReference = (version) => {
  if (existsSync(version)) return resolve(version);
  if (!/^[\w.-]+$/.test(version)) {
    console.error(`not a version or a directory: ${version}`);
    process.exit(1);
  }
  const work = mkdtempSync(join(tmpdir(), 'ansimax-ref-'));
  try {
    npm(['pack', `ansimax@${version}`], work);
    const tarball = readdirSync(work).find((f) => f.endsWith('.tgz'));
    execFileSync('tar', ['-xzf', tarball], { cwd: work, stdio: 'pipe' });
  } catch (error) {
    console.error(`could not fetch ansimax@${version} as the reference build.`);
    console.error('needs network access, plus npm and tar on PATH (Windows 10 1803+ ships tar).');
    console.error('pass an already-unpacked package directory instead:');
    console.error('  node .verify/identical-to-published.mjs path/to/package');
    console.error(`\n${error.message}`);
    process.exit(1);
  }
  return join(work, 'package');
};
