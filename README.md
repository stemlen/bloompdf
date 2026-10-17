# 🌸 BloomPDF — free, private PDF tools in your browser

BloomPDF is a suite of 29 PDF tools built with **Next.js 15**, **React 19** and **Tailwind CSS**. Every tool runs **entirely in the browser**: files are never uploaded, and there are no servers, API keys or accounts. The site is a static export that deploys to Cloudflare Pages (or any static host).

---

## ✨ Tools

| Category | Tools |
| --- | --- |
| Organize | Merge, Split, Remove pages, Extract pages, Organize (reorder/rotate/delete), Scan to PDF |
| Optimize | Compress (image re-encoding + structural cleanup, target-size mode), Repair |
| Intelligence | OCR (Tesseract.js, searchable PDF or plain text) |
| Convert to PDF | JPG/PNG, Word (.docx), PowerPoint (.pptx), Excel (.xlsx), HTML, Markdown, Text |
| Convert from PDF | JPG/PNG (single or ZIP), Word (.docx), PowerPoint (.pptx), Excel (.xlsx), PDF/A |
| Edit | Rotate, Page numbers, Watermark, Crop, Edit PDF (separate app at editor.bloompdf.app) |
| Security & forms | Fill & sign forms, Protect (AES-256/128), Unlock |

### How the "no server" conversions work
- **Word / Excel / PowerPoint → PDF**: the Office file is parsed in the browser (`mammoth`, `exceljs`, a custom PPTX reader in `src/lib/pptxToHtml.ts`) into HTML, then `src/lib/htmlRender.ts` paginates it without splitting lines, paints each page with the browser's own renderer, and adds an invisible text layer so the PDF stays searchable. Legacy binary `.doc/.xls/.ppt` files get a clear "save as .docx/.xlsx/.pptx" message.
- **PDF → Word / Excel / PowerPoint**: `pdfjs-dist` extracts positioned text, which is rebuilt into paragraphs/headings (`docx`), rows/columns (`exceljs`) or image slides with notes (`pptxgenjs`). See `src/lib/pdfConvert.ts`.
- **Compress**: embedded images are decoded, downscaled and re-encoded as JPEG; unreachable objects, thumbnails and metadata are removed; target-size mode falls back to rasterizing pages only when needed (and says so).
- **Protect / Unlock / Forms / PDF/A**: `@cantoo/pdf-lib` and `pdf-lib`.

Scan to PDF (OpenCV) and OCR (Tesseract) download their open-source engines from a CDN on first use; documents still never leave the device.

---

## 🎨 Design system

- Logo, doodles and illustrations are hand-written SVG components in `src/components/art/` (`Logo`, `Doodles`, `Illustrations`, `CategoryIcon`, `PageHero`).
- Tool icons (`src/components/icons/ToolIcons.tsx`) are tinted with their category colour and brighten automatically in dark mode.
- Fonts: Inter (UI) + Caveat (hand-written accents), self-hosted via `next/font`.
- Theme colours are CSS variables in `src/app/globals.css`; Tailwind opacity modifiers (`bg-primary/10`) work through `color-mix`.
- Tool screens share the building blocks in `src/components/tools/kit.tsx`.

---

## 🚀 Development

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # static export to ./out (also copies the pdf.js worker into /public)
```

### Deploy to Cloudflare Pages
- Build command: `npm run build`
- Output directory: `out`
- Or from the CLI: `npm run pages:deploy`

No environment variables or API keys are needed.

---

## ✅ Testing

End-to-end tests drive every tool in a real Chromium against the static build, check the downloaded files (page counts, encryption, DOCX/XLSX/PPTX contents) and smoke-test every page in light, dark and mobile layouts.

```bash
npm run fixtures            # generate sample PDF/DOCX/XLSX/PPTX/... inputs into tests/fixtures
npm run build
npx playwright install chromium
npm run test:e2e
```

The OCR and Scan to PDF tests need network access to download their engines.

---

## 📄 License

MIT — see LICENSE. A product by [Stemlen](https://stemlen.com).
