param(
    [Parameter(Position = 0)]
    [string]$Message
)

if ([string]::IsNullOrWhiteSpace($Message)) {
    $Message = Read-Host 'Commit message (e.g. Update trip setup)'
}
if ([string]::IsNullOrWhiteSpace($Message)) {
    Write-Error 'A commit message is required. No files were staged.'
    exit 1
}

# Stage additions, edits, and deletions from the repository root, not the caller's directory.
git -C $PSScriptRoot add --all -- .
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

git -C $PSScriptRoot diff --cached --quiet --exit-code
switch ($LASTEXITCODE) {
    0 { Write-Output 'No changes to commit.'; exit 0 }
    1 { }
    default { exit $LASTEXITCODE }
}

# Pass the message through stdin so quotes and non-ASCII text are preserved.
$previousEncoding = $OutputEncoding
try {
    $OutputEncoding = [System.Text.UTF8Encoding]::new($false)
    $Message.Trim() | git -C $PSScriptRoot commit --file=-
    $commitExitCode = $LASTEXITCODE
} finally {
    $OutputEncoding = $previousEncoding
}
exit $commitExitCode
