# Working in Front Desk

- Before you write code for a feature or a change, open the skill drawing-board. Say so in every order that hands such work on. Design: `docs/design.md`. Architecture: `docs/architecture.md`. Law: `.lawcheck/`. Whoever writes code does not touch the law, new types included.
- Each new copy of this repository first runs `git config core.hooksPath .githooks`, so that every commit asks the law. The job `check` at GitHub asks the whole law, the types and the tests again.
- Before you speed up, mend, move or take away a test, or touch the simulator, open the skill proving-ground. Say so in every order that hands such work on.
- Before you change what people see, open the gallery: `node test/gallery.mjs <folder outside the repository>`. Shape it there with the real views, never in a mock-up, and compare all states before and after (`--from <commit>`).
- Design by the skill Drawing Board and test by the skill Proving Ground. One part of them is left out here: nobody plants faults or mistakes on purpose, not in the code, the tests or the design.
- This repository is public, and every push is seen at once. No real name of a computer, a client, a project or a person, no address, no key and no path of somebody's disk stands in a file, a test or a commit message. Examples are invented. The names of the owner's public projects may be written.
- Everything in it is in English, the words of the page too. A question, an answer and a file stay in the language in which they were written.
