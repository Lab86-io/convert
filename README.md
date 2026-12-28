# Lab86 Convert

A private, browser-only universal file converter for
[convert.lab86.io](https://convert.lab86.io). Drop a mixed batch, choose an
output per file, convert sequentially, then download files individually or as
a ZIP. The original heic.lab86.io address redirects here.

Files never leave the browser. There is no upload endpoint, account, database,
or server-side file processing.

## Supported conversions

- Images: HEIC/HEIF, JPEG, PNG, WebP, AVIF, GIF, BMP → JPEG, PNG, WebP, PDF
- Audio: MP3, WAV, FLAC, AAC, M4A, OGG, Opus → MP3, WAV, FLAC, M4A, OGG, Opus
- Video: MP4, MOV, WebM, MKV, AVI, MPEG → MP4, WebM, GIF, or extracted audio
- Zoom recovery: unconverted `.zoom` media → gallery MP4, M4A, or WAV
- Data: JSON, YAML, CSV, XML → JSON, YAML, CSV, XML
- Text: TXT, Markdown, HTML → TXT, Markdown, HTML
- Documents: DOCX → HTML, Markdown, TXT; PDF → TXT

Only valid edges are exposed in the UI. Animated image inputs use their first
frame, scanned PDFs need OCR, and complex Word layout may be simplified. Media
conversion is capped at 500 MB because it runs in browser memory. Zoom recovery
accepts source recordings up to 2 GB.

Zoom recovery recognizes the standard `_01.zoom` media and `_02.zoom` control
pair, validates the proprietary packet container, and preserves independent
camera/screen streams in a gallery MP4. See
[the recovery notes](docs/zoom-recovery.md) for limitations and source research.

## Stack

- TanStack Start, React 19, TypeScript, Vite, Tailwind CSS v4
- `heic-to` and Canvas for images
- `ffmpeg.wasm` for audio/video
- Papa Parse, YAML, and fast-xml-parser for structured data
- Marked and Turndown for markup
- Mammoth, PDF.js, and pdf-lib for documents
- Client Zip for local batch downloads
- Biome, Vitest, Testing Library, and a Playwright smoke test

## Architecture

- `src/lib/formats.ts` — typed format registry and explicit conversion graph
- `src/lib/engines/` — lazy-loaded image, media, data, text, and document engines
- `src/lib/engines/zoom.ts` — defensive Zoom packet inspection and local media recovery
- `src/lib/convert.ts` — engine dispatcher and ZIP creation
- `src/lib/use-conversion-queue.ts` — mixed queue, per-file targets, progress,
  retries, sequential processing, and object URL lifecycle
- `src/lib/pages.ts` — every page's copy, title and description, in one place
- `src/lib/seo.ts` — head tags, structured data, `sitemap.xml` and `llms.txt`,
  all built from `pages.ts`
- `src/lib/queue-context.tsx` — holds the batch above the routes, so moving
  between pages keeps it
- `src/components/` — the machine (dropzone), workspace, file row, and page layout
- `src/routes/$tool.tsx` — the converter pages, such as `/heic-to-jpg`
- `scripts/e2e-smoke.mjs` — real Chromium HEIC/data/media smoke coverage

## Pages and search

To change a page or add one, edit `src/lib/pages.ts`. Navigation, the sitemap,
`llms.txt`, canonicals and structured data follow. Then:

1. Set the page's `updated` date. Google ignores `<lastmod>` when it isn't true.
2. Run `CHROMIUM_PATH=/path/to/chrome pnpm og` to redraw the share pictures.
3. After it's live, tell Bing and the other IndexNow engines:

```bash
curl -X POST https://api.indexnow.org/indexnow \
  -H 'content-type: application/json; charset=utf-8' \
  -d '{"host":"convert.lab86.io","key":"244151c9f2b6bfee109113994d777ed1","urlList":["https://convert.lab86.io/heic-to-jpg"]}'
```

Add a page only when it says something the others don't. Google treats a page per
"X to Y" pairing as [scaled content abuse](https://developers.google.com/search/docs/essentials/spam-policies),
so related formats share one. Google Search ignores `llms.txt`; it's there for
other assistants.

## Commands

```bash
pnpm install
pnpm dev
pnpm check
pnpm test
pnpm typecheck
pnpm build
pnpm start
pnpm verify
pnpm og
```

The production build copies the single-thread FFmpeg core into
`.output/public/ffmpeg/` and serves the Nitro app from
`.output/server/index.mjs`.

## Production

`convert.lab86.io` runs on Railway using `railway.toml`:

- Project: `lab86-convert`
- Service: `web`
- Environment: `production`
- Health check: `/`

Deploy the current directory with:

```bash
railway up --service web --environment production --detach -m "Describe release"
```

`heic.lab86.io` runs a second copy of this app on the lab86 Linux server. For that
host name, `src/start.ts` redirects to `convert.lab86.io` with a 301. The copy still
serves the converter on its local port as a fallback.
