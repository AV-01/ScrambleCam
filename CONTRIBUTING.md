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

If a reconstruction fails or looks wrong, open the solve and go to **Analysis → Debug report**. Use **Copy report** to paste it into a GitHub issue or **Download JSON** to attach it. Include the report even if ScrambleCam marks the solve as successful. The report includes diagnostics and recording metadata without the footage itself.

Describe what you expected, what ScrambleCam showed, and the first replay timestamp where they differ. If the replay starts on the wrong color, include which center colors actually faced up and toward the camera at pickup and which colors the replay showed. Include your device and browser and the expected moves if you know them. A short clip can help reproduce the problem. GitHub issues and attachments are public, so share footage only if you are comfortable making it public.

## Send a change

Open an issue to discuss larger changes, then open a pull request describing the problem, the change, and the checks you ran. Small, focused changes are easier to review. Keep existing third-party license notices and credits with the code they cover.

All commits must follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/). Use the format `type(scope): description`, with an optional scope. For example, `fix: handle a missing finish frame` or `docs(contributing): require conventional commits`.
