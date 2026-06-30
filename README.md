# Buzzer Game Moderation Console

This is an app that allows users to track matches, share posts and content, and monitor players in their leagues.

## Task Ownership

**Rohit Pani** - Publishing infrastructure, API research, Authentication flows, and Automating workflows

**Fayz** - Image generation experience, UI, Layout Rendering, Export Functionality

**Diremu** - Implementing the particiant system, CRUD operations, and the core data consistency layer

**Rediet** - Live console UI, Timer simulation, and event registration logic

## Branching convention
A new branch for a task should be started with `dev-username` e.g `dev-diremu`, `dev-rinix`

Do not push directly to `main` branch as that is bad commit practice.

## Project Setup
Packages should be installed via the following command
`npm install`

After installation, run the next command
`npm run start`

## Detection Lab

The Detection Lab (`/game-mapper/detection-lab`, admin-only) is a browser-only
object detector for the match clip — it runs YOLOv8 / YOLO11 (ONNX Runtime Web,
WebGPU with automatic WASM fallback) or COCO-SSD (TensorFlow.js), switchable from
a dropdown. No Python or server inference at runtime. The YOLO `.onnx` weights are
not committed; see [`src/assets/models/README.md`](src/assets/models/README.md)
for how to add them.

## Releases and versioning

The project uses [Semantic Versioning](https://semver.org/) with git tags, and the
`CHANGELOG.md` is generated from the conventional commit history (the same
convention commitlint already enforces on every commit).

Release tooling is [`commit-and-tag-version`](https://github.com/absolute-version/commit-and-tag-version).
A release bumps the version (from the commit types since the last tag), regenerates
the changelog, commits, and creates the `vX.Y.Z` tag.

### Cutting a release

1. Preview what the next release will be without changing anything:
   ```
   npm run release:dry
   ```
2. Cut the release (version bump, changelog, commit, and tag):
   ```
   npm run release
   ```
3. Push the release commit and its tag:
   ```
   git push --follow-tags
   ```

The version bump is derived from the commits: `fix:` gives a patch, `feat:` gives a
minor, and a `BREAKING CHANGE:` footer gives a major. To force a specific bump, use
`npm run release -- --release-as minor` (or `patch` / `major`).

### Deploy

- Frontend: deploys on the release tag once Amplify is pointed at tags instead of the
  `dev` branch (Amplify console change, owned by Asmir).
- Backend: deploy stays manual. Cut the release, push tags, then run `vercel --prod`.

### Baseline tag

`1.0.0` is the first tagged release. After this lands on `dev`, tag that commit so
future releases diff from it:
```
git tag v1.0.0 && git push origin v1.0.0
```