# Userscripts

- One plain `.user.js` file per script in the repo root. No build step, no dependencies.
- Pushing to `main` is the release: installed copies update from the raw file. Bump `@version` in every push that changes a script, or nobody gets the change.
- Never rename a script file or change its `@name` or `@namespace`. That breaks updates for everyone who has it installed.
- `ometv-ip-grabber` and `ometv-unblock` use single whole numbers for `@version` (`3`, `4`), the others use `1.0.0` style.
- Add new scripts to the table in `README.md`.
