# Problems and fixes

Errors that happened in earlier projects. Search this page for the words of your error message.

## Website

| Symptom | Cause | Fix |
|---|---|---|
| Page opened by double-click shows nothing; console: "CORS", "Failed to fetch", "module script" | browsers block modules, workers and downloads on `file://` pages | open it through `node tools/serve.mjs` |
| "navigator.gpu is undefined" or "No available adapters" | browser or computer without WebGPU | fall back to WebAssembly; on Linux enable WebGPU in `chrome://flags` or use another browser |
| "shader-f16 not supported" or garbage output on WebGPU | the model file needs 16-bit support the graphics card lacks | load the `fp32`, `q4` or `q8` file instead |
| The tab crashes or reloads during loading | the model needs more memory than the device allows | offer a smaller model; on phones stay under about 1.5 GB |
| "QuotaExceededError" or "Unexpected internal error" when caching | the browser's storage for this site is full, or one file is too large for one cache entry | delete old models in the site's storage (Inspect, Application, Storage), store large files in parts |
| Download fails with "offset is out of bounds"; progress over 100 percent | own download code trusted `Content-Length`, which is the compressed size on GitHub Pages | grow the buffer as bytes arrive; use the header only when the response is not compressed |
| HTTP 429 from Hugging Face | many downloads from one network at once | download before class; stagger downloads |
| HTTP 401 or 403 from Hugging Face | the model is gated or private | choose a model that is not gated, or host your own copy where its license allows |
| Page freezes during inference | the model runs on the main thread | move it into a Web Worker |
| Boxes appear in the wrong place | coordinates are in the model's 640 x 640 letterboxed space | subtract the padding, divide by the scale factor |
| Model output shows up as HTML, or breaks the page | output inserted with `innerHTML` | use `textContent` |
| A large model's download stops partway; "QuotaExceededError" | the browser gives this site too little storage (Chrome gives a share of the free disk; one test browser allowed 1.2 GB) | free disk space, use a smaller model, or show the visitor how much space the model needs |
| An agent calls the same tool again and again, or calls "function_name" | the model is too small for tools (Qwen3.5 0.8B did both) | use Qwen3.5 2B or larger, fewer tools per question, and the repeat guard in `snippets/agent.js` |
| HTTP 502, 504 or 429 from overpass-api.de | the shared OpenStreetMap service is busy | handle the error, keep queries small, or download the data once as GeoJSON (`data-and-maps.md`) |
| "blocked by CORS policy" in the console | the web service does not allow requests from web pages | save its data as a file in `site/data/` instead of calling it from the page |

## GitHub and Git

| Symptom | Cause | Fix |
|---|---|---|
| 404 on the live address | Pages off, workflow failed, or wrong address | Settings, Pages, Source "GitHub Actions"; look at the Actions tab |
| The Actions tab shows "Get Pages site failed" | GitHub Pages is not switched on, or the repository is private on a free plan | make the repository public, then Settings, Pages, Source "GitHub Actions", and run the workflow again (Actions, Publish site, Run workflow) |
| Works locally, file missing online | upper and lower case differ in a file name, or a link starts with `/` | run `node tools/check-site.mjs` |
| "File ... is 120.00 MB; this exceeds GitHub's file size limit" | a model or dataset was committed | remove it from the commit (ask the agent: "undo the last commit but keep the files", then add the file to `.gitignore`), and host it on Hugging Face |
| Push rejected: "Updates were rejected because the remote contains work" | changes were made on GitHub or another computer | `git pull`, then push again |
| GitHub warns about a secret in a commit | a token was committed | revoke the token on the service's website first, then remove it from the code |

## Python and training

| Symptom | Cause | Fix |
|---|---|---|
| Training is very slow; `torch.cuda.is_available()` prints `False` on an NVIDIA computer | PyTorch's processor-only build is installed | reinstall with the CUDA build (`setup.md`) and update the NVIDIA driver |
| "CUDA out of memory" | batch or picture size too large for the graphics card | smaller batch size, smaller pictures, 8-bit or 4-bit loading, or Colab |
| "running scripts is disabled on this system" (PowerShell) | Windows script policy | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| "No module named ..." although it was installed | a different Python or environment runs | use `uv run python ...` inside the project folder |
| Colab disconnects in the middle | idle timeout or usage limit of the free tier | save checkpoints to Google Drive or Hugging Face during training; Kaggle gives about 30 GPU hours per week with sessions up to 12 hours |
| Training on a Mac fails with an MPS error about an unsupported operation | the operation is missing on Apple graphics | set `PYTORCH_ENABLE_MPS_FALLBACK=1`, or train in Colab |
| YOLO export: output shape is `(1, 84, 8400)` instead of `(1, 300, 6)` | exported with the classic head | export with `nms=False` (`training/vision-yolo.md`) |
| Files locked, training stops with permission errors on Windows | OneDrive syncs the project folder | move the project out of synced folders |
