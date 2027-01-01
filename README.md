# ScrambleCam

ScrambleCam is a 3×3 speedcubing timer with webcam recording, move reconstruction, and CFOP solve review. Solve history and recordings are stored in the browser. The configured reconstruction server receives sampled frames after a recorded solve. Results depend on what the camera can see, and some solves will be reported as unverified.

## Demo

https://github.com/user-attachments/assets/561ee543-7699-4650-9e3a-3da259cb29f0

The 30-second walkthrough shows a recorded solve, replay speed controls, a Coach tip that jumps to the relevant moment, and the reconstructed moves. [Try ScrambleCam](https://scramble.cam).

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

See the [Modal service guide](cloud/README.md) for deployment and API details. Include the solve's debug report when [reporting unexpected reconstruction results](CONTRIBUTING.md#report-reconstruction-problems).

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, checks, and how to report a reconstruction problem.

## Credits

- Timer interface from [CubeDesk](https://github.com/kash/cubedesk).
- Original cube detection and pose weights from [joongpa’s magic-stew](https://github.com/joongpa/magic-stew/tree/c8f7f96a48b81e22f2e16a1b5c8764f6a132ce7f). ScrambleCam uses FP16 conversions of these checkpoints. The [model catalog](packages/app/src/camera/model-download.ts) records the exact originals and their hashes.

See [third-party notices](THIRD_PARTY_NOTICES.md) for source provenance and licenses.
