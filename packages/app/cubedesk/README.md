# CubeDesk web client

This directory contains the browser client and shared code from [CubeDesk](https://github.com/kash/cubedesk/tree/51e853a3d32a9ac45fd6d74d7cbbf4f57cdbfad8), licensed under [GPL v3 or later](LICENSE.md). CubeDesk's browser assets and notices are under `packages/app/public/cubedesk`. The vendored cubejs 1.3.2 model uses the [MIT license](../public/cubedesk/cubejs-license.txt).

From the repository root, run `npm install` and `npm run dev`. The root URL opens CubeDesk in guest mode. It generates scrambles in a browser worker and saves guest solves in IndexedDB. The CubeDesk account and multiplayer server is outside this integration. The cpTimer screen and its existing solve history are accessible at `/cptimer.html` on the same origin.
