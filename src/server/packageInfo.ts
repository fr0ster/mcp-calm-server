import * as fs from 'node:fs';
import * as path from 'node:path';

export const PACKAGE_NAME = '@mcp-abap-adt/calm-server';

/**
 * The version in this package's own `package.json`, resolved from the
 * compiled file's location (`dist/server` → package root), the same way
 * `calm-mcp version` reads it. Falls back to `0.0.0` when the manifest
 * can't be read, so a broken install never stops the server starting.
 */
export function packageVersion(
  manifest = path.resolve(__dirname, '../../package.json'),
): string {
  try {
    const parsed = JSON.parse(fs.readFileSync(manifest, 'utf8')) as {
      version?: unknown;
    };
    return typeof parsed.version === 'string' ? parsed.version : '0.0.0';
  } catch {
    return '0.0.0';
  }
}
