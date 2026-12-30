# Contributing to ScrambleCam

ScrambleCam is a 3×3 timer with camera reconstruction and CFOP review. Contributions to the interface, reconstruction accuracy, documentation, and tests are welcome. The [README](README.md) maps the main directories.

## Get started

Use Node.js 26 and npm.

```sh
git clone https://github.com/AV-01/ScrambleCam.git
cd ScrambleCam
npm ci
npm run prepare:ort
npm run dev -- --host 127.0.0.1
```

Open the URL Vite prints. Camera access requires localhost or HTTPS. Timing and UI work locally. The default settings point reconstruction requests to a hosted Modal endpoint, so recording and analyzing a solve can use that service. The [server guide](cloud/README.md) explains how to run your own Modal deployment.

## Check changes

Run checks relevant to your change:

```sh
npm run typecheck
npm test
npm run build
```

For the C++ server and decoder:

```sh
cmake -S cloud -B out/cloud -DCMAKE_BUILD_TYPE=Release
cmake --build out/cloud --parallel
ctest --test-dir out/cloud --output-on-failure
```

The TypeScript suite has known failures in the settings, routes, sharing, and vision-client tests. If a check fails, include its output in your pull request and describe whether the failure also occurs on the base branch.

## Report reconstruction problems

Open an issue with the scramble, expected moves if known, the displayed result or error, device and browser, and what was visible at the beginning and end of the solve. A short video with permission to share and its ground-truth moves can help reproduce the problem. Public issues and attachments are visible to everyone, so share footage only if you are comfortable making it public.

## Send a change

Open an issue to discuss larger changes, then open a pull request describing the problem, the change, and the checks you ran. Small, focused changes are easier to review. Use a conventional commit subject such as `fix: handle a missing finish frame`. Keep existing third-party license notices and credits with the code they cover.
