# Counterstance: the rules of this folder

This is where the real game is made. The old build (`D:\code\MeProjects\Counterstance`, live at counterstance.vercel.app) is frozen: it
is the proof of concept and the parts shelf. Nothing comes across by default.

## How we work (approved 2026-11-09)

1. You direct. I question, recommend and build; a thought from you is not an order.
2. Nothing is built, committed or pushed without your word.
3. What you approve is kept and what you reject stays out, listed where the work is.
4. I check what a script can check, show you pictures early, and never slow your PC while you play.

## Added 2026-11-10

5. Your recorded words first. Before any design or story answer I look up what you already settled and say it back with its date; then
   one worked-through answer with what it breaks. No quick menus.
6. One thing at a time. The next thing waits until you have looked at or played the last.
7. When I am unsure, I ask.

## Where things are

- What the game is: `VISION.md` (a draft until you have cut it).
- The story, the world's rules and the plan live in the old tree for now, as committed there on 2026-11-10 (`15c59e92`):
  `Storyboard.md`, `dev/refs/lanes/2026-11-10-rules-page-draft.md`, `dev/refs/lanes/2026-11-10-plan-draft.md`. They move here when you
  say so, so there is never more than one living copy.
- Proofs go under `proofs/`, one folder each, with what was asked, what was made and what was not checked.

## Where this folder is saved (2026-11-16)

This folder is in the Counterstance repository (`D:\code\MeProjects\Counterstance`, GitHub `SheruShafiq/Counterstance`, private) as
`CounterstanceGame/`. You, 2026-11-16: "all of the Counterstance progress, including the new engine stuff should be in the same
Counterstance repo until we begin making the new version, right now we are just experimenting", after finding this folder had no git
for six days: "I didn't know that our repository wasn't being updated in realtime, that's a problem".

- Git only finds the repository from inside `D:\code\MeProjects\Counterstance`. To save: there, `git add CounterstanceGame/<your folder>`,
  commit, push. Add only your own folder; never `git add -A` (the old build's loose files are not yours).
- Work here is committed and pushed as it is made. That is my reading of your words above, set against rule 2; strike it if it is wrong.
- **Media is not on GitHub yet (2026-11-16).** Models, renders and videos here go through Git LFS, and GitHub refused them: "This
  repository exceeded its LFS budget". Until you raise that budget, or say to keep media in ordinary git, commit text only (notes,
  tools, data); a commit holding a `.png`, `.jpg`, `.mp4`, `.blend` or `.glb` cannot be pushed and blocks every push after it.
  The media as it stood today is held locally at the tag `backup-consolidate-2026-11-16`.
- Left out of git because they rebuild: Python environments, compiled output, the Blender profile, `.blend1` backups, Jolt's source.
