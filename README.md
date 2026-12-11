# vgit

`vgit` is an accessible Git interface prototype.

The command engine for `vgit` is frontend-neutral. The terminal CLI today and future graphical UI both consume the same command contracts and results.

## Requirements

- Node.js 18 or later
- Git (for contributors to run integration tests)

## Accessibility

The terminal output conveys meaning through text, headings, lists, and label/value pairs.

The terminal output does not rely on color alone.

## Available Commands

Currently, there are 12 available commands:

- status
- branch list
- branch create <branch-name>
- branch delete <branch-name>
- branch switch <branch-name>
- branch rename <current-branch-name> <new-branch-name>
- tag list
- tag create lightweight <tag-name>
- tag create annotated <tag-name> <tag-message>
- tag delete <tag-name>
- tag show <tag-name>
- stash list

To discover commands, simply run the program without any arguments.

## Get Started

Note: the program is still under development so some commands might not work as expected.

After cloning the repository, execute the following:

```bash
npm install
npm run build
node dist/cli.js
```

## Development

For testing, use `npm run test`.

For running the CLI, use `npm run start -- `.
