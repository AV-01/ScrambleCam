# CubeCam

CubeCam is a 3×3 speedcubing timer with webcam recording, move reconstruction, and CFOP solve review. Solve history and recordings are stored in the browser. The configured reconstruction server receives sampled frames after a recorded solve. Results depend on what the camera can see, and some solves will be reported as unverified.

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

See the [Modal service guide](cloud/README.md) for deployment and API details. Include the scramble, expected moves, and a clip you have permission to share when reporting a reconstruction issue.

The web and server history comes from the cpTimer web timer branch. The iOS app lives in the separate CubeVision-iOS repository. See [third-party notices](THIRD_PARTY_NOTICES.md) for the upstream UI and dependencies.
