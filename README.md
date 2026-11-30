# Garden Game (Browser Edition)

A static, browser-based Three.js implementation of the [Bonn Spatial Memory Lab Garden Game](https://github.com/BonnSpatialMemoryLab/GardenGameTask) for practicing and exploring allocentric and egocentric spatial memory systems without lab hardware or installation.

Play online: [https://namjul.github.io/garden-game/](https://namjul.github.io/garden-game/)

## Features

- **Faithful 3D Garden Encoding:** Navigate a 20 × 20 virtual-unit fenced meadow (black north fence, three brown fences, three intramaze landmark trees, uniform horizon, steering bicycle handlebars) to encounter two animals per round (one stable location, one unstable location).
- **Allocentric & Egocentric Recall:** Recall each animal on a bird's-eye allocentric square map (N/S/E/W) and a start-relative polar egocentric map (Ahead/Behind/Left/Right, Close/Far), with 2-second true-location feedback and exact analytical surrogate-ranked scoring.
- **Bilingual Text & Audio (EN/DE):** Includes English and German UI, animal sounds for all 14 species, ambient garden audio, and the 5-part spoken practice tutorial (Trial 0).
- **Configurable Settings & Shareable Seeds:** Toggle original defaults (60 rounds, 3-second start hold, adaptive score adjustment, score screen every 4 rounds) or share a `?seed=...` URL so two players run the exact same trial sequence.
- **Desktop & Mobile Ready:** Keyboard/mouse primary controls with responsive touch joystick and tap-to-place map controls on mobile browsers. Pure static build with zero backend dependencies.

## Controls

- **Desktop (Encoding):** `Arrow Up` / `W` to move forward, `Arrow Left/Right` or `A`/`D` to turn, hold `Y` or `Shift` to move faster, `X` / `Space` / `Enter` to confirm start, `Esc` to pause.
- **Desktop (Retrieval):** `Arrow Keys` / `WASD` or mouse click-and-drag on the map to move the response marker; `X` / `Space` / `Enter`, double-click, or the Confirm button to submit.
- **Mobile:** On-screen virtual joystick and `Fast` hold button during encoding; direct touch drag on the map and `Confirm` button during retrieval.

## Development

Tooling is pinned via [mise](https://mise.jdx.dev/) (`mise.toml`).

```bash
mise install
mise exec -- npm install
mise exec -- npm run dev
```

### Build & Test

```bash
mise exec -- npm test
mise exec -- npm run build
mise exec -- npm run preview
```

The production output in `dist/` is a self-contained static site using relative asset paths (`base: './'`).

### Usage Tracking & Cloudflare Pages

Optional privacy-preserving usage and score tracking (Turso + Cloudflare Pages Function `/track`) is documented in [docs/usage-tracking.md](docs/usage-tracking.md). Run `./scripts/setup-usage-wizard.sh` for guided Turso and Cloudflare Pages provisioning.

### Regenerating Audio Assets

Compressed MP3 assets in `public/audio/` are generated from the reference Unity project using `ffmpeg`:

```bash
bash scripts/convert-audio.sh
```

## License & Attribution

Licensed under the GNU General Public License v3.0 ([LICENSE](LICENSE)).

Original Garden Game task © 2024–2025 Bonn Spatial Memory Lab (Laura Nett, Tim A. Guth, Philipp K. Büchel, and Lukas Kunz, Department of Epileptology, University Hospital Bonn). Browser adaptation modified in 2026: ported from Unity/C# and MATLAB to TypeScript/Three.js, with research-specific features (Subject ID configuration files, MATLAB/DAQ triggers, phototransistor triggers, Tobii eye tracking, and frame-level log files) removed and shareable seeded sessions plus an in-game guide added.
