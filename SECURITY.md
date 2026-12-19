# Reporting a vulnerability

Use [GitHub’s private vulnerability report form](https://github.com/drpaneas/rattlebyexample/security/advisories/new) for issues affecting the website, example downloads or build workflows. Include the affected page or commit, the impact, and minimal steps to reproduce it. Remove credentials, private code and personal data. Keep sensitive details out of public issues and pull requests.

For bugs in the language, compiler or prover, consult the [upstream Rattle project](https://github.com/sujayakar/rattle/security). For incorrect lesson text or unexpected output without security impact, [open an issue](https://github.com/drpaneas/rattlebyexample/issues/new).

## Running examples safely

The [Rattle threat model](https://github.com/sujayakar/rattle/blob/4130089dfda3b62e07f206d0dfb3dbb35529425f/rattle/docs/THREAT_MODEL.md) assumes trusted sources, dependencies, build files and caches. Review changes before running them. Use a disposable Linux environment without credentials or private files. The archive checker executes compiled programs on that host.

Maintainers should inspect changes to workflows, build scripts, source code and dependencies before approving an outside workflow run. Keep pull request jobs read-only. Only the deployment job on `main` needs permission to publish to GitHub Pages.
