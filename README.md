<div align="center">

<img src="packages/app/public/icon3.svg" alt="ScrambleCam logo" width="88" height="88" />

# ScrambleCam

**A 3×3 speedcubing timer that watches your solve and breaks it down step by step.**

[Try it live](https://scramble.cam) ·
[Report a bug](https://github.com/AV-01/ScrambleCam/issues/new/choose) ·
[Contribute](CONTRIBUTING.md) ·
[AGPL-3.0 License](LICENSE)

[![Website](https://img.shields.io/badge/live-scramble.cam-2ea44f?style=flat-square&logo=googlechrome&logoColor=white)](https://scramble.cam)
[![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-blue?style=flat-square)](LICENSE)
[![Node.js 26](https://img.shields.io/badge/Node.js-26-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white)](package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](tsconfig.json)
[![C++17](https://img.shields.io/badge/C++17-00599C?style=flat-square&logo=cplusplus&logoColor=white)](cloud/CMakeLists.txt)
[![GitHub stars](https://img.shields.io/github/stars/AV-01/ScrambleCam?style=flat-square&logo=github&label=stars)](https://github.com/AV-01/ScrambleCam/stargazers)
[![GitHub issues](https://img.shields.io/github/issues/AV-01/ScrambleCam?style=flat-square&logo=github&label=issues)](https://github.com/AV-01/ScrambleCam/issues)
[![Conventional Commits](https://img.shields.io/badge/commits-conventional-FE5196?style=flat-square&logo=conventionalcommits&logoColor=white)](CONTRIBUTING.md)

</div>

ScrambleCam records your webcam while you solve a 3×3 cube, reconstructs your moves from the footage, and splits the solve into CFOP stages: cross, F2L pairs, OLL, PLL, and AUF. Replay the reconstruction, see which case you got, and jump straight to the moment a Coach tip is about.

Solve history and recordings stay in your browser. When cloud reconstruction is enabled, the configured reconstruction server receives sampled frames after a recorded solve. Results depend on what the camera can see, and some solves are reported as unverified.

## Demo

https://github.com/user-attachments/assets/561ee543-7699-4650-9e3a-3da259cb29f0

The 30-second walkthrough shows a recorded solve, replay speed controls, a Coach tip that jumps to the relevant moment, and the reconstructed moves.

## Features

| | |
| --- | --- |
| **Webcam timer** | CubeDesk-style timer with inspection, holds, and WCA-style averages and bests. |
| **Move reconstruction** | Rebuilt from sampled frames with a portable C++17 cube decoder. |
| **CFOP review** | Cross colour detection, F2L pair splits, OLL/PLL case names, and AUF, for both TypeScript and the native engine. |
| **Coach tips** | Hints that jump to the exact moment in the replay. |
| **Analysis & debug reports** | Inspect splits, replay speed, and export a debug report to report reconstruction problems. |
| **Local-first** | Timer, history, and recordings are stored in the browser. |

## Run the web app

Use Node.js 26 and npm.

```sh
npm ci
npm run prepare:ort
npm run dev -- --host 127.0.0.1
```

Open the localhost URL that Vite prints. Timing and the web interface work without a Modal account. The app uses the configured hosted endpoint when cloud reconstruction is enabled. Camera access requires HTTPS or localhost.

Run `npm run build` to generate the static site in `packages/app/dist`. Serve the site over HTTPS with a fallback to `index.html` for client-side routes.

## Work on reconstruction

| Path | Contents |
| --- | --- |
| [packages/app](packages/app) | Browser timer, recording, solve viewer, and CubeDesk UI |
| [cloud](cloud) | Modal API, GPU inference, and CPU reconstruction executable |
| [packages/cube-core](packages/cube-core) | Portable C++ cube engine, fitter, decoder, and coach |
| [packages/cfop](packages/cfop) | CFOP decision analysis library and CLI |
| [packages/decoder](packages/decoder) and [packages/vision](packages/vision) | Browser reconstruction and vision libraries |
| [packages/engine](packages/engine) and [packages/coach](packages/coach) | Cube simulation, solve splits, and coaching |

Run `npm test` for the TypeScript tests. Build and test the CPU server code locally with CMake and a C++17 compiler:

```sh
cmake -S cloud -B out/cloud -DCMAKE_BUILD_TYPE=Release
cmake --build out/cloud --parallel
ctest --test-dir out/cloud --output-on-failure
```

See the [Modal service guide](cloud/README.md) for deployment and API details, and the [CFOP engine design](docs/CFOP-ENGINE-DESIGN.md) and [cloud reconstruction notes](docs/CLOUD-RECONSTRUCTION.md) for how it works under the hood.

## Contributing

Contributions to the interface, reconstruction accuracy, documentation, and tests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, checks, Conventional Commit rules, and how to [report unexpected reconstruction results](CONTRIBUTING.md#report-reconstruction-problems) with the solve's debug report.

## Credits

- Timer interface from [CubeDesk](https://github.com/kash/cubedesk).
- Original cube detection and pose weights from [joongpa’s magic-stew](https://github.com/joongpa/magic-stew/tree/c8f7f96a48b81e22f2e16a1b5c8764f6a132ce7f). ScrambleCam uses FP16 conversions of these checkpoints. The [model catalog](packages/app/src/camera/model-download.ts) records the exact originals and their hashes.

See [third-party notices](THIRD_PARTY_NOTICES.md) for source provenance and licenses.
