// Renders every [data-excalidraw-src] element as a read-only Excalidraw canvas.
// Loaded as a module, so the browser runs it once per page however many
// shortcodes there are.
const EXCALIDRAW = "@excalidraw/excalidraw@0.18.1";
const DEPS = "deps=react@19.2.0,react-dom@19.2.0";

window.EXCALIDRAW_ASSET_PATH = `https://esm.sh/${EXCALIDRAW}/dist/prod/`;

const css = document.createElement("link");
css.rel = "stylesheet";
css.href = `https://esm.sh/${EXCALIDRAW}/dist/prod/index.css`;
document.head.appendChild(css);
// Excalidraw measures its container on mount, so its CSS must be in place first.
const cssLoaded = new Promise((resolve) => {
  css.onload = css.onerror = resolve;
});

const [{ createElement }, { createRoot }, { Excalidraw }, LZString] = await Promise.all([
  import("https://esm.sh/react@19.2.0"),
  import("https://esm.sh/react-dom@19.2.0/client"),
  import(`https://esm.sh/${EXCALIDRAW}?${DEPS}`),
  import("https://esm.sh/lz-string@1.5.0").then((m) => m.default),
  cssLoaded,
]);

// Obsidian's Excalidraw plugin stores the scene in a ```compressed-json block
// (LZString base64, wrapped across lines) or, with compression off, ```json.
function parseScene(text) {
  const block = text.match(/```(compressed-json|json)\s*\n([\s\S]*?)```/);
  if (!block) return JSON.parse(text); // plain .excalidraw file
  const [, kind, body] = block;
  const json = kind === "compressed-json"
    ? LZString.decompressFromBase64(body.replace(/\s+/g, ""))
    : body;
  return JSON.parse(json);
}

const siteTheme = () =>
  document.documentElement.classList.contains("theme--dark") ? "dark" : "light";

async function mount(el) {
  try {
    const res = await fetch(el.dataset.excalidrawSrc);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const scene = parseScene(await res.text());

    const root = createRoot(el);
    let api;
    // Fit the drawing to the box whenever the canvas size changes (Excalidraw
    // can report a stale size at first), until the reader pans or zooms.
    let fittedSize = "";
    let readerMoved = false;
    const moved = () => (readerMoved = true);
    el.addEventListener("pointerdown", moved, { capture: true });
    el.addEventListener("wheel", moved, { capture: true, passive: true });
    const render = () =>
      root.render(
        createElement(Excalidraw, {
          initialData: {
            elements: scene.elements ?? [],
            files: scene.files ?? {},
            appState: { viewBackgroundColor: scene.appState?.viewBackgroundColor },
          },
          excalidrawAPI: (a) => (api = a),
          // There is no "scene loaded" event, so fit from onChange. fitToContent
          // zooms out to fit but never past 100%.
          onChange: (elements, appState) => {
            if (readerMoved || appState.isLoading || !elements.length || !api) return;
            const size = `${appState.width}x${appState.height}`;
            if (size === fittedSize) return;
            fittedSize = size;
            requestAnimationFrame(() => api.scrollToContent(elements, { fitToContent: true }));
          },
          viewModeEnabled: true,
          zenModeEnabled: true,
          theme: siteTheme(),
          UIOptions: {
            canvasActions: {
              changeViewBackgroundColor: false,
              clearCanvas: false,
              export: false,
              loadScene: false,
              saveAsImage: false,
              saveToActiveFile: false,
              toggleTheme: false,
            },
          },
        }),
      );
    render();

    // Follow the site's light/dark switch.
    new MutationObserver(render).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
  } catch (err) {
    el.querySelector(".excalidraw-embed__status").textContent =
      `Could not load drawing (${err.message}).`;
    console.error("excalidraw-embed:", el.dataset.excalidrawSrc, err);
  }
}

document.querySelectorAll("[data-excalidraw-src]").forEach(mount);
