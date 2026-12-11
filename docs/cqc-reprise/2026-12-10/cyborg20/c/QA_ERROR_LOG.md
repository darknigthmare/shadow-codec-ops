# QA tooling observations

- No image_gen generation errors or refusals occurred in the fifteen recorded calls.
- `view_image` of the native RGBA tool files appeared nearly black because the preview exposed hidden RGB instead of compositing alpha. Every final native output was nevertheless passed to `view_image`; the image_gen returned illustrations were visible. Browser screenshots on a checkerboard were then created without changing any source PNG pixels and physically inspected.
- First browser preview attempt failed because Playwright's default bundled chromium_headless_shell was absent. The installed `/usr/bin/chromium` was selected, without downloading a browser.
- Second preview attempt using `file://` navigation returned `net::ERR_BLOCKED_BY_ADMINISTRATOR`. A temporary local HTTP server served only the task's c folder, and all five browser previews completed successfully. The server was closed after screenshots.
- Preview screenshots and geometry grid screenshots are QA documents. They are not resized or composited production sprites; the candidates and original archive remain byte-identical to the tool-native files.
