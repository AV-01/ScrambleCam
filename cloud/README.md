# ScrambleCam Modal service

Runs **only** the camera vision models (NVIDIA T4 GPU via `onnxruntime-gpu`), the native C++17 observation fitter + legal-move decoder (`cptimer_cloud`), and the native C++17 CFOP analysis engine (`cfop`).

The API has no database or user accounts. The timer normally sends a pack of sampled JPEG frames. The video-file path decodes an upload through a temporary file and deletes the file after decoding.

## Deploy on Modal (one-time)

```sh
pip install modal
modal setup
modal deploy cloud/modal_app.py
```

Modal prints your endpoint URL, e.g.:

```
https://av-01--cptimer-vision-api-api.us-east.modal.run
```

## Measured Live Smoke Test (T4 CUDA, 1 s / 20-frame clip)

- `GET /health` (cold): **3.45 s**
- `POST /v1/cfop` (warm, missed OLL-skip review): **0.60 s**
- `POST /v1/reconstruct` (1st CUDA load, 20 blank frames): **4.26 s** (`modelLoadMs: 1394.5`, `inferenceMs: 1469.6`, `providers: ['CUDAExecutionProvider', 'CPUExecutionProvider']`)
- `POST /v1/reconstruct` (warm T4, 20 blank frames): **0.69 s** round-trip (`totalMs: 209.2`, `inferenceMs: 141.5`, `decodeMs: 11.5`, `solveMs: 7.6`)

*(Blank frames only trigger `bbox` detection, not `pose` + full move search—test with a real filmed 3×3 solve to measure full end-to-end latency.)*

## Optional Auth & CORS

```sh
modal secret create cptimer-cloud \
  CPTIMER_API_TOKEN="your-random-secret" \
  CPTIMER_ALLOWED_ORIGINS="https://your-site.example,http://localhost:5174"
```

Attach `secrets=[modal.Secret.from_name("cptimer-cloud")]` in `@app.function(...)` if you want Bearer authentication enforced on `POST /v1/reconstruct` and `POST /v1/cfop`.

## Connect the website

The timer's default endpoint is set by `DEFAULT_CLOUD_VISION_ENDPOINT` in [settings.ts](../packages/app/src/data/settings.ts). To distribute a build that uses your own Modal app by default, update that value before building the site. The browser uses `/v1/reconstruct` for a recorded solve and `/v1/cfop` for decision review.

## Endpoints

- `GET /health` → service status & GPU tier
- `POST /v1/reconstruct` → multipart (`framesPack` or `video`, `scramble`, `startMs`, `stopMs`, `topFace`, `frontFace`, `sampleFps`, `analyzeCfop`, `twoLook`)
- `POST /v1/cfop` → JSON (`{ state, moves, cross, twoLook }`)
