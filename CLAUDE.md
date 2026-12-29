# Userscripts

- Every script has its own folder: `<name>/<name>.user.js` plus a `README.md`. No build step, no dependencies, no GitHub releases.
- Pushing to `main` is the release: installed copies update from the raw file. Bump `@version` in every push that changes a script, or nobody gets the change.
- Never rename or move a script file or change its `@name` or `@namespace`. That breaks updates for everyone who has it installed.
- `ometv-ip-grabber` and `ometv-unblock` use single whole numbers for `@version` (`3`, `4`), the others use `1.0.0` style.
- Link new scripts in the root `README.md`. Anything shared, like the install steps, goes there; script readmes only cover what is unique to that script.
