# Link version (claude.ai artifact)

The shareable link runs the same `public/` files with `shim.js` in front of them. The shim replaces the Node server inside the browser: Claude replies come from the artifact's `sample` capability, the live transcript from `dictation`, and Rooted's voice from `tts`. Data is stored in the browser's localStorage. To rebuild it, copy `public/*.js`, `public/styles.css`, this `index.html`, `shim.js` and `audio/am1.mp3` into one folder and publish that folder.
