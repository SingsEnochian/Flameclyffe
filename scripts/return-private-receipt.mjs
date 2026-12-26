import fs from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

// Windows PowerShell 5.1 exposes the .NET Framework FileStream ACL constructor.
// Create with a protected ACL before accepting any receipt bytes.
const createPrivate = `
$ErrorActionPreference = 'Stop'
$user = [Security.Principal.WindowsIdentity]::GetCurrent().User
$acl = [Security.AccessControl.FileSecurity]::new()
$acl.SetAccessRuleProtection($true, $false)
$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($user,'FullControl','Allow'))
$file = [IO.FileStream]::new($env:WG_RECEIPT_TEMP,[IO.FileMode]::CreateNew,
  [Security.AccessControl.FileSystemRights]::FullControl,[IO.FileShare]::None,
  4096,[IO.FileOptions]::None,$acl)
try {
  $actual = $file.GetAccessControl()
  $rules = $actual.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier])
  if (!$actual.AreAccessRulesProtected -or $rules.Count -ne 1 -or
      $rules[0].IdentityReference.Value -ne $user.Value) { throw 'Private ACL unavailable' }
  [Console]::OpenStandardInput().CopyTo($file)
} catch {
  $file.Dispose()
  [IO.File]::Delete($env:WG_RECEIPT_TEMP)
  throw
} finally { $file.Dispose() }
`;

export async function writeReceipt(destination, text) {
  const target = path.resolve(destination);
  await fs.mkdir(path.dirname(target), { recursive: true });
  const tmp = target + '.tmp-' + randomUUID();
  if (process.platform === 'win32') {
    const shell = path.join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe');
    execFileSync(shell, ['-NoProfile', '-NonInteractive', '-Command', createPrivate], {
      input: Buffer.from(text), windowsHide: true, env: { ...process.env, WG_RECEIPT_TEMP: tmp },
    });
  } else {
    const handle = await fs.open(tmp, 'wx', 0o600);
    try {
      try { await handle.writeFile(text); } finally { await handle.close(); }
    } catch (error) {
      await fs.unlink(tmp);
      throw error;
    }
  }
  try { await fs.rename(tmp, target); }
  catch (error) { await fs.unlink(tmp); throw error; }
}
