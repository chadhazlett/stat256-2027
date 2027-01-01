# Practice pages

- `docs/practice/config.js`: course id, web app address, and which sets are shown. The only file that differs between courses.
- `docs/practice/engine.js`: shared engine. New topics don't change it.
- `docs/practice/sets/<set>.js`: one file per question set. Question types: number, choice (with an optional figure), order (proof steps), written. Add its name to `sets` in `config.js`.
- `docs/practice/sets/written.json`: written questions, their key points and model answers.
- `Code.gs`: the Google Sheet script that logs answers, writes the report and gets AI feedback. It runs in the Sheet, not from this folder.

New course: copy `docs/practice/`, change `config.js`, and add a row to the Sheet's Settings tab.
Add `?test=1` to the practice address to log under `<course>-test`, separate from students.
This repo is public, so no keys go in it.
