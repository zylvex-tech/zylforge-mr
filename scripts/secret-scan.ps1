# Secret scanner — flags likely secrets in the git-tracked tree without printing them.
#
# Scans tracked files for common key shapes and reports file:line with the
# secret MASKED (prefix + ****). It never prints a full candidate value.
# Run from the repository root.
#
#   pwsh -File scripts/secret-scan.ps1          # report only
#   pwsh -File scripts/secret-scan.ps1 -Fail    # also exit 1 when a hit is found (CI gate)
#
# Patterns deliberately require a long token run (>= 16 chars) so short test
# fixtures like "sk-test" / "sk-typed" are not flagged.
param([switch]$Fail)

$ErrorActionPreference = "Stop"

$patterns = @(
    'sk-[A-Za-z0-9]{16,}',
    'xpl_[A-Za-z0-9]{16,}',
    'ghp_[A-Za-z0-9]{20,}',
    'AKIA[0-9A-Z]{16}',
    'Bearer [A-Za-z0-9._-]{20,}'
)

$maskRules = @(
    @{ Pattern = 'sk-[A-Za-z0-9]{16,}'; Mask = 'sk-****' },
    @{ Pattern = 'xpl_[A-Za-z0-9]{16,}'; Mask = 'xpl_****' },
    @{ Pattern = 'ghp_[A-Za-z0-9]{20,}'; Mask = 'ghp_****' },
    @{ Pattern = 'AKIA[0-9A-Z]{16}'; Mask = 'AKIA****' },
    @{ Pattern = 'Bearer [A-Za-z0-9._-]{20,}'; Mask = 'Bearer ****' }
)

$found = 0
foreach ($pattern in $patterns) {
    $hits = git grep -nE $pattern -- ':(exclude)vendor' 2>$null
    if ($LASTEXITCODE -eq 0 -and $hits) {
        foreach ($line in $hits) {
            $masked = $line
            foreach ($rule in $maskRules) {
                $masked = $masked -replace $rule.Pattern, $rule.Mask
            }
            Write-Host $masked
            $found++
        }
    }
}

if ($found -eq 0) {
    Write-Host "No tracked secrets found."
} else {
    Write-Host "WARNING: $found potential secret(s) found (values masked). Review and rotate."
}

if ($Fail -and $found -gt 0) {
    exit 1
}
exit 0
