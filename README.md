# BloomPDF — free, private PDF tools in your browser

BloomPDF is a suite of 29 PDF tools built with **Next.js 15**, **React 19** and **Tailwind CSS**. Every tool runs **entirely in the browser**: files are never uploaded, and there are no servers, API keys or accounts. The site is a static export that deploys to Cloudflare Pages (or any static host).

---

## Tools

| Category | Tools |
| --- | --- |
| Organize | Merge, Split, Remove pages, Extract pages, Organize (reorder/rotate/delete), Scan to PDF |
| Optimize | Compress (image re-encoding + structural cleanup, target-size mode), Repair |
| Intelligence | OCR (Tesseract.js, searchable PDF or plain text) |
| Convert to PDF | JPG/PNG, Word (.docx), PowerPoint (.pptx), Excel (.xlsx), HTML, Markdown, Text |
| Convert from PDF | JPG/PNG (single or ZIP), Word (.docx), PowerPoint (.pptx), Excel (.xlsx), PDF/A |
| Edit | Rotate, Page numbers, Watermark, Crop, Edit PDF (the AI PDF editor, a separate app at editor.bloompdf.app) |
| Security & forms | Fill & sign forms, Protect (AES-256/128), Unlock |

### How the "no server" conversions work
- **Word / Excel / PowerPoint → PDF**: the Office file is parsed in the browser (`mammoth`, `exceljs`, a custom PPTX reader in `src/lib/pptxToHtml.ts`) into HTML, then `src/lib/htmlRender.ts` paginates it without splitting lines, paints each page with the browser's own renderer, and adds an invisible text layer so the PDF stays searchable. Legacy binary `.doc/.xls/.ppt` files get a clear "save as .docx/.xlsx/.pptx" message.
- **PDF → Word / Excel / PowerPoint**: `pdfjs-dist` extracts positioned text, which is rebuilt into paragraphs/headings (`docx`), rows/columns (`exceljs`) or image slides with notes (`pptxgenjs`). See `src/lib/pdfConvert.ts`.
- **Compress**: embedded images are decoded, downscaled and re-encoded as JPEG; unreachable objects, thumbnails and metadata are removed; target-size mode falls back to rasterizing pages only when needed (and says so).
- **Protect / Unlock / Forms / PDF/A**: `@cantoo/pdf-lib` and `pdf-lib`.

Scan to PDF (OpenCV) and OCR (Tesseract) download their open-source engines from a CDN on first use; documents still never leave the device.

---

## Design system

Plain and document-like: a white page, large readable text, hairline rules, and one accent colour taken from the logo. The aim is that someone who has never edited a PDF can finish a task without help.

- **Home page** (`src/app/page.tsx`, `src/components/landing/`): choose a file and see the tools that fit it. `src/lib/handoff.ts` passes the file on to the tool you pick.
- **Tool screens** (`src/components/tools/`): the document is on the left, the choices on the right and the main button at the bottom right. Only the start screen shows until a file is chosen. New tools should use the parts in `kit.tsx`; the layout itself is the `.ws` classes in `globals.css`.
- **Search** (`Ctrl/⌘ + K`): matches everyday words such as "make smaller", using the tags in `src/lib/tools.ts`.
- **Tool page copy**: the "How it works" steps are in `src/lib/toolSteps.ts`; FAQs and metadata are in `src/lib/seoData.ts`.
- **Logo and tool icons** are the original artwork (`public/BloomPDF.png`, `public/logo.png`, `src/components/icons/ToolIcons.tsx`). `public/brand/` holds trimmed copies of the logo for the light and dark themes.
- **Font**: Atkinson Hyperlegible Next, made by the Braille Institute for legibility, served from `src/fonts/` (SIL Open Font License).
- **Colours** are CSS variables in `src/app/globals.css`, with light and dark values.
- **Home page screenshots** are taken from the real tools. After changing how a tool looks, run `npm run build && npm run screens && npm run build`.

---

## Development

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # static export to ./out (also copies the pdf.js worker into /public)
```

### The PDF engine
`public/engine` is a built copy of the PDF editor's Word, table and compression code. Don't edit it by hand: change the [editor](https://github.com/stemlen/bloom-pdf-editor) instead.

`.github/workflows/engine-update.yml` checks the editor's `main` once a day. When code the engine uses has changed, it rebuilds the engine, builds the site, runs the converter tests and opens a pull request, or updates the open one. It never merges. If the build or a test fails, the run fails and there is no pull request. To check right away, start **Update the PDF engine** from the Actions tab, or run `npm run engine:update` locally.

The repository setting **Settings → Actions → General → Allow GitHub Actions to create and approve pull requests** must be on.

### Deploy to Cloudflare Pages
- Build command: `npm run build`
- Output directory: `out`
- Or from the CLI: `npm run pages:deploy`

No environment variables or API keys are needed.

---

## Testing

End-to-end tests drive every tool in a real Chromium against the static build, check the downloaded files (page counts, encryption, DOCX/XLSX/PPTX contents) and smoke-test every page in light, dark and mobile layouts. They also run accessibility checks (axe) on the pages and on the tools with a file open.

```bash
npm run fixtures            # generate sample PDF/DOCX/XLSX/PPTX/... inputs into tests/fixtures
npm run build
npx playwright install chromium
npm run test:e2e
```

The OCR and Scan to PDF tests need network access to download their engines.

---

## License

MIT — see LICENSE. A product by [Stemlen](https://stemlen.com).
