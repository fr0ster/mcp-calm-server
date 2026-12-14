import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { packageVersion } from '../../../server/packageInfo';

describe('packageVersion', () => {
  test("matches this package's package.json", () => {
    const manifest = path.resolve(__dirname, '../../../../package.json');
    const expected = (
      JSON.parse(fs.readFileSync(manifest, 'utf8')) as { version: string }
    ).version;
    expect(packageVersion(manifest)).toBe(expected);
  });

  test('falls back to 0.0.0 when the manifest is missing or has no version', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'calm-pkg-'));
    expect(packageVersion(path.join(dir, 'missing.json'))).toBe('0.0.0');
    const noVersion = path.join(dir, 'package.json');
    fs.writeFileSync(noVersion, '{}');
    expect(packageVersion(noVersion)).toBe('0.0.0');
  });
});
