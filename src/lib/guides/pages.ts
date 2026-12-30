import { guide, type BlogPost } from "./types";

/** Guides for the tools that arrange, shrink, change, sign and read PDFs. */
export const pageGuides: BlogPost[] = [
  guide({
    slug: "how-to-merge-pdf-files-without-uploading",
    title: "How to merge PDF files without uploading them",
    seoTitle: "How to Merge PDF Files Free, Without Uploading",
    description: "Join several PDFs into one file in the order you want. Up to 20 files at a time, free, and nothing leaves your device. A short guide with pictures.",
    category: "Arrange pages",
    tags: ["merge pdf", "combine pdf", "join pdf files", "merge pdf without uploading"],
    relatedTools: ["merge-pdf", "organize-pdf", "split-pdf", "compress-pdf"],
    tool: "merge-pdf",
    answer: "Open Merge PDF, choose two or more files and put them in order by dragging or with the arrows. Press Merge PDFs, then Download PDF. The files are joined in your browser, so they are never uploaded.",
    steps: [
      ["Choose your PDFs", "Open [Merge PDF](/tools/merge-pdf) and pick all the files at once, or drag them in together. Add more brings in others later."],
      ["Put them in order", "Drag a file to move it, or use the arrows under it. Sort by name helps when files are numbered, such as 01, 02, 03.", "merge-pdf-order", "Three PDFs side by side with the arrow that moves one later ringed"],
      ["Merge and download", "Press Merge PDFs, then Download PDF. Your original files stay as they were.", "merge-pdf-done", "The message Your PDFs are joined with the Download PDF button ringed"],
    ],
    content: `
## Before you join them

- **Need only some pages?** [Extract those pages](/blog/how-to-extract-pages-from-a-pdf) first, or merge everything and [take out the extras](/blog/how-to-delete-pages-from-a-pdf).
- **Sideways pages?** [Turn them](/blog/how-to-rotate-a-pdf) after merging, so you only do it once.
- **Photos or Word files to include?** Turn them into PDFs first with [JPG to PDF](/blog/how-to-convert-jpg-to-pdf) or [Word to PDF](/blog/convert-word-to-pdf-preserve-formatting).

## Limits

You can join up to 20 files at a time, each up to 100 MB. For more than 20, merge them in groups, then merge the results. A very large job needs memory, so close other tabs if your computer slows down.

## Why it matters that nothing is uploaded

The files people merge are often payslips, contracts, medical letters and bank statements. Many online tools send them to a server and delete them later. Here the joining happens inside your browser, so there is no copy anywhere else. You can check: choose your files, turn off your internet connection, and merge.
`,
    faqs: [
      ["Is there a limit to how many PDFs I can merge?", "20 files at a time, up to 100 MB each. There is no daily limit."],
      ["Will merging lower the quality?", "No. Pages are copied as they are."],
      ["Can I merge a PDF that has a password?", "Unlock it first with its password, then merge the unlocked copy."],
      ["Can I put page numbers on the merged file?", "Yes. Open the result in Add Page Numbers."],
    ],
  }),

  guide({
    slug: "how-to-split-a-pdf",
    title: "How to split a PDF into separate files",
    seoTitle: "How to Split a PDF Into Multiple Files",
    description: "Cut one PDF into several: by page ranges, one file per page, or every few pages. Free, in your browser, with pictures and examples of what to type.",
    category: "Arrange pages",
    tags: ["split pdf", "separate pdf pages", "divide pdf", "pdf splitter"],
    relatedTools: ["split-pdf", "extract-pages", "remove-pages", "merge-pdf"],
    tool: "split-pdf",
    answer: "Open Split PDF and choose your file. Type the pages for each new file, such as 1-3, 4-8, and press Split PDF. Each range becomes its own PDF. Download them one by one, or all together.",
    steps: [
      ["Choose a PDF", "Open [Split PDF](/tools/split-pdf) and choose your file. You'll see a small picture of every page."],
      ["Say where to cut", "Type page ranges with commas between them. 1-3, 4-8 makes two files. The list below shows what you'll get.", "split-pdf-ranges", "The ranges 1-3 and 4-8 typed in, with two new files listed below"],
      ["Split and download", "Press Split PDF. Press Download all, or use the small arrow beside one file.", "split-pdf-done", "The message Your PDF is split with two files ready to download"],
    ],
    content: `
## Three ways to split

| Choice | What it does | Example |
| --- | --- | --- |
| By range | One file for each range | 1-5, 6-10 gives two files |
| Specific | A separate file for each page you list | 1, 3 gives two one-page files |
| Fixed | Cuts every few pages | 2 turns 8 pages into four files |

## Use the page count, not the printed number

The numbers you type count from the first page of the file. If a report has a cover and a contents page, the page marked "1" may be page 3 of the PDF. Look at the small pictures to be sure.

## Split, extract or remove?

- **Split** when you want several files.
- **[Extract](/blog/how-to-extract-pages-from-a-pdf)** when you want a few pages in one new file.
- **[Remove](/blog/how-to-delete-pages-from-a-pdf)** when you want everything except a few pages.
`,
    faqs: [
      ["Can I split a PDF into single pages?", "Yes. Choose Fixed and set it to 1. Every page becomes its own file."],
      ["Does splitting change my original?", "No. You get new files, and the original stays as it was."],
      ["Can I split a PDF by file size?", "Not directly. Split it into ranges, or compress it if the goal is to fit an email limit."],
    ],
  }),

  guide({
    slug: "how-to-delete-pages-from-a-pdf",
    title: "How to delete pages from a PDF",
    seoTitle: "How to Delete Pages From a PDF for Free",
    description: "Remove blank, wrong or private pages from a PDF by clicking them. You get a new file and keep your original. Free, no sign-up, with pictures.",
    category: "Arrange pages",
    tags: ["delete pages from pdf", "remove pdf pages", "delete blank pages pdf"],
    relatedTools: ["remove-pages", "extract-pages", "organize-pdf"],
    tool: "remove-pages",
    answer: "Open Remove Pages, choose your PDF and click the pages you don't want. They fade and show a bin. Press Remove Pages, then Download PDF. The new file has only the pages you kept.",
    steps: [
      ["Choose a PDF", "Open [Remove Pages](/tools/remove-pages) and choose your file."],
      ["Click the pages to take out", "Each page you click fades and shows a bin. Click it again to keep it.", "remove-pages-choose", "Eight pages, two of them faded with a bin to show they will be removed"],
      ["Remove and download", "The button tells you how many pages will go. Press it, then Download PDF.", "remove-pages-done", "The message The pages are gone with the Download PDF button ringed"],
    ],
    content: `
## Pages people often remove

- Blank pages left by a scanner that copies both sides.
- A cover sheet or fax page.
- Terms and conditions you don't need to print.
- Pages meant for someone else.

## Removing private pages

The pages are erased from the new file, along with their notes, bookmarks and form answers, so the person you send it to can't bring them back. If only part of a page is private, keep the page and [redact those lines](/blog/how-to-redact-a-pdf).

After you delete pages, look at the page numbers printed on the rest. If there is a gap that might confuse people, [add new numbers](/blog/how-to-add-page-numbers-to-a-pdf).
`,
    faqs: [
      ["Can I get a deleted page back?", "It's still in your original file, which isn't changed. Start again from that."],
      ["Can I delete pages on my phone?", "Yes. Open the tool in your phone's browser and tap the pages."],
      ["What if I want to keep only two pages out of fifty?", "Use Extract Pages. It's quicker to pick the ones you want."],
    ],
  }),

  guide({
    slug: "how-to-extract-pages-from-a-pdf",
    title: "How to extract pages from a PDF",
    seoTitle: "How to Extract Pages From a PDF for Free",
    description: "Copy the pages you need out of a long PDF into a new file. Type page numbers or click the pages. Free, in your browser, with step-by-step pictures.",
    category: "Arrange pages",
    tags: ["extract pages from pdf", "save one page of pdf", "copy pdf pages"],
    relatedTools: ["extract-pages", "split-pdf", "remove-pages"],
    tool: "extract-pages",
    answer: "Open Extract Pages and choose your PDF. Type the pages you want, such as 2, 5-6, or click them. Leave Save as one PDF on to keep them together, press Extract, then download the new file.",
    steps: [
      ["Choose a PDF", "Open [Extract Pages](/tools/extract-pages) and choose your file."],
      ["Pick the pages", "Type their numbers with commas and dashes. 2, 5-6 means pages 2, 5 and 6. Or go to the Pages tab and click them.", "extract-pages-choose", "The page numbers 2, 5-6 typed in, with those pages chosen"],
      ["Extract and download", "Press Extract, then download the new PDF.", "extract-pages-done", "The message Your pages are ready with the download button ringed"],
    ],
    content: `
## One file or several

Save as one PDF keeps all the pages you picked in one file. Turn it off, and each range becomes a file of its own.

The Size tab cuts the whole document into parts of the same length, for example ten pages each. Turn Save as one PDF off to get separate files. It's handy for sharing a long manual in sections.

## Save just one page

Type its number and press Extract. To send it as a picture instead, for a chat or a slide, use [PDF to JPG](/blog/how-to-convert-pdf-to-jpg).
`,
    faqs: [
      ["Does extracting remove the pages from my original?", "No. They are copied. Your original stays the same."],
      ["Can I change the order of the pages I extract?", "Not here. Put them in order afterwards with Organize PDF."],
      ["Is the quality the same?", "Yes. Pages are copied as they are, with their text and pictures."],
    ],
  }),

  guide({
    slug: "how-to-rearrange-pdf-pages",
    title: "How to rearrange pages in a PDF",
    seoTitle: "How to Rearrange PDF Pages for Free",
    description: "Put PDF pages in the right order by dragging them. Turn or delete pages, or add blank ones, on the same screen. Free, with a picture of each step.",
    category: "Arrange pages",
    tags: ["rearrange pdf pages", "reorder pdf", "organize pdf", "move pages in pdf"],
    relatedTools: ["organize-pdf", "merge-pdf", "rotate-pdf", "remove-pages"],
    tool: "organize-pdf",
    answer: "Open Organize PDF and choose your file. Drag the page pictures into the order you want, or click a page and use Earlier and Later. Press Save new PDF, then download it.",
    steps: [
      ["Choose a PDF", "Open [Organize PDF](/tools/organize-pdf) and choose your file. Every page appears as a small picture."],
      ["Move the pages", "Drag a page to its new place. Or click it, then press Earlier, Later, Move to the start or Move to the end. You can choose several pages and move them together.", "organize-pdf-move", "A chosen page with the Earlier button ringed"],
      ["Save", "Press Save new PDF, then Download PDF.", "organize-pdf-done", "The message Your PDF is ready with the Download PDF button ringed"],
    ],
    content: `
## More you can do on this screen

- **Turn pages** with Rotate Left and Rotate Right, one or many.
- **Delete pages** you don't need.
- **Add a blank page**, for example so a chapter starts on the right-hand side of a printed book.

## Fixing a scan with mixed-up sides

Some scanners do all the front sides, then all the back sides. You end up with 1, 3, 5, 6, 4, 2. For a few pages, drag them into order here. For a long document, scan again with the two-sided setting on, because it's faster.

## Working without a mouse

You don't need to drag. Press Tab to reach a page, Enter to choose it, then use the Earlier and Later buttons.
`,
    faqs: [
      ["Can I move several pages at once?", "Yes. Click each page you want, then use the move buttons."],
      ["Do links and bookmarks still work?", "Links to web pages do. Bookmarks and links from one page to another are lost, so keep your original if you need them."],
      ["Can I add pages from another PDF?", "Merge the two files first, then arrange the pages here."],
    ],
  }),

  guide({
    slug: "how-to-scan-documents-to-pdf",
    title: "How to scan paper to PDF with your phone",
    seoTitle: "How to Scan Documents to PDF With Your Phone",
    description: "Take a photo of a paper page and turn it into a straight, clean PDF. No scanner and no app needed. Tips for sharp photos, and pictures of every step.",
    category: "Arrange pages",
    tags: ["scan to pdf", "scan document with phone", "photo to pdf", "phone scanner"],
    relatedTools: ["scan-to-pdf", "ocr-pdf", "jpg-to-pdf", "compress-pdf"],
    tool: "scan-to-pdf",
    answer: "Take a photo of the page in good light. Open Scan to PDF in your phone's browser and choose the photo. The tool finds the edges of the paper and straightens it. Pick Clean up for crisp text, add more pages if you need to, and press Save as PDF.",
    steps: [
      ["Take the photo", "Put the paper on a dark, plain surface near a window. Hold the phone above it and get all four corners in the picture."],
      ["Check the edges", "Open [Scan to PDF](/tools/scan-to-pdf) and choose the photo. If a corner is off, drag its round handle to the edge of the paper.", "scan-to-pdf-corners", "A tilted page on a table with a handle on each corner"],
      ["Clean it up", "Clean up is already chosen: it makes the paper white and the text dark. Original, Colour, Grey and Black & white are there too. Press Add more photos for more pages.", "scan-to-pdf-clean", "The Clean up button ringed beside the photographed page"],
      ["Save", "Press Save as PDF. Each photo becomes a page, and the PDF downloads."],
    ],
    content: `
## Photos that scan well

- Use daylight, or light from the side. A lamp right above makes a bright spot.
- Keep your own shadow off the page.
- Flatten folds before you start.
- Hold still for a second, and tap the screen to focus on the text.
- Contrast helps: white paper on a white table makes the edges hard to find.

## Which look to choose

| Look | Good for |
| --- | --- |
| Clean up | Letters, forms, stamped papers and most printed pages |
| Colour | Photos, and leaflets with coloured backgrounds |
| Grey | Pencil and faint print |
| Black & white | Plain text that you will print or copy |

## Make the words searchable

A scan is a picture. To search it or copy text from it, run it through [OCR PDF](/blog/how-to-make-a-scanned-pdf-searchable) afterwards.
`,
    faqs: [
      ["Do I need to install a scanner app?", "No. It works in your phone's browser with photos you take."],
      ["Are my photos uploaded?", "No. The browser downloads the edge-finding software and runs it on your device. The photos stay there."],
      ["Can I scan several pages into one PDF?", "Yes. Add all the photos and they become pages in one file."],
      ["Can I scan handwriting?", "Yes, as a picture. Turning handwriting into typed text rarely works well."],
    ],
  }),

  guide({
    slug: "how-to-compress-a-pdf",
    title: "How to compress a PDF to a smaller size",
    seoTitle: "How to Compress a PDF (Even Under a Size Limit)",
    description: "Make a PDF small enough to email or upload. See how small each level makes it, or type a limit such as 500 KB. Free, with pictures.",
    category: "Shrink or repair",
    tags: ["compress pdf", "reduce pdf size", "make pdf smaller", "compress pdf to 500kb"],
    relatedTools: ["compress-pdf", "split-pdf", "edit-pdf"],
    tool: "compress-pdf",
    answer: "Open Compress PDF, choose your file and keep the Balanced level, or pick Target size and type the limit you've been given. Each level shows about how big the new file will be. Press Compress PDF, then download it.",
    steps: [
      ["Choose a PDF", "Open [Compress PDF](/tools/compress-pdf) and choose your file."],
      ["Choose how small", "Each level shows about how big the new file will be. Balanced suits most files. Light keeps more picture detail, and Strong makes the pictures smallest. If a website gives you a limit, use Target size and type it. You get the best picture quality that fits.", "compress-pdf-level", "The compression levels with Balanced ringed"],
      ["Check the result", "Press Compress PDF. Compare the sizes, then download.", "compress-pdf-done", "A PDF that went from 3.2 MB to 17.8 KB, 99% smaller"],
    ],
    content: `
## How much smaller will it get?

It depends on what's inside. The file in the picture above is our own example: three pages with one large photo that was stored in a wasteful way. It went from 3.2 MB to 17.8 KB. That is an unusually good result.

- **Scans and photos** usually shrink a lot.
- **Text made in Word** is often small already and may barely change.
- **A file that has been compressed before** has little left to give.

## Common size limits

Gmail allows 25 MB of attachments in one email. Many work email systems allow less, often around 10 MB. Job and government websites can ask for 2 MB, 500 KB or even 100 KB. Check the page you are uploading to, and use Target size.

## If it's still too big

1. [Remove pages](/blog/how-to-delete-pages-from-a-pdf) nobody needs.
2. [Split it](/blog/how-to-split-a-pdf) and send it in two parts.
3. Scan again in black and white at 200 to 300 dots per inch.

To understand what happens inside the file, read [how PDF compression works](/blog/pdf-compression-how-it-works).
`,
    faqs: [
      ["Does compressing a PDF lower the quality?", "Pictures lose some detail, more at the Strong level. Text is never touched, so it stays sharp and you can still select it. If your size can't be reached that way, the tool tells you and offers to turn the pages into pictures. It only does that if you press the button."],
      ["Can I compress a PDF to exactly 100 KB?", "You can get it just under 100 KB. Choose Target size and type 100. The tool finds the best quality that fits and never goes over. It also shows how small the file can get, because a long document may not go that low."],
      ["Is there a size limit?", "Files can be up to 100 MB."],
      ["Why did my file hardly shrink?", "It has mostly text, or its pictures were already small."],
    ],
  }),

  guide({
    slug: "how-to-repair-a-damaged-pdf",
    title: "How to repair a damaged PDF",
    seoTitle: "How to Repair a Corrupted PDF That Won't Open",
    description: "Try to rescue a PDF that won't open or shows an error. What the checks mean, which repair to try first, and what to do if it can't be saved. Free.",
    category: "Shrink or repair",
    tags: ["repair pdf", "corrupted pdf", "pdf won't open", "fix damaged pdf"],
    relatedTools: ["repair-pdf", "compress-pdf", "edit-pdf"],
    tool: "repair-pdf",
    answer: "Open Repair PDF and choose the damaged file. Start with Quick repair, which rebuilds the file and keeps the text. If the result still won't open, try Thorough repair, which redraws each page as a picture. Badly cut-off files can't always be rescued.",
    steps: [
      ["Choose the damaged file", "Open [Repair PDF](/tools/repair-pdf) and choose it. The tool checks the file and lists what it finds."],
      ["Start with Quick repair", "It rebuilds the file's structure and keeps the text when it can. If the file is too damaged for that, it saves the pages as pictures. The box on the left shows the problems and the chance of rescuing the file.", "repair-pdf-check", "A damaged report with two problems found and Quick repair ringed"],
      ["Repair, download and check", "Press Repair PDF, then download. Open the new file and look at every page.", "repair-pdf-done", "The message Your PDF is repaired with the Download PDF button ringed"],
    ],
    content: `
## First, check the simple things

- **Download it again.** A broken connection often leaves half a file. Compare the size with the original.
- **Try another program.** If it opens in your browser but not elsewhere, the file is probably fine.
- **Ask for it again.** The sender may have a good copy, and that beats any repair.
- **Look at the ending.** A file called report.pdf.docx or report.zip isn't a PDF.

## Quick or thorough?

**Quick repair** fixes the index that tells a reader where each page is. In the picture above, the end of our example file was missing, and this brought all three pages back.

**Thorough repair** draws each page and saves it as a picture. Use it when pages open but look wrong. You can't select the text afterwards, but [OCR](/blog/how-to-make-a-scanned-pdf-searchable) can bring it back.

## What can't be repaired

If part of the file was never saved, that part is gone. The same is true for a memory card that failed halfway through. And if the PDF asks for a password, it isn't damaged. It's locked, and you need to [unlock it with the password](/blog/how-to-unlock-a-pdf).
`,
    faqs: [
      ["Why do PDFs get damaged?", "Most often a download or copy was interrupted. Failing disks, and programs that crash while saving, also cause it."],
      ["Is it safe to repair an important file?", "Yes. The tool makes a new file and leaves the damaged one as it is."],
      ["Will I get all my pages back?", "Often, when only the index is broken. Always compare the page count with what you expect."],
    ],
  }),

  guide({
    slug: "how-to-rotate-a-pdf",
    title: "How to rotate a PDF and save it that way",
    seoTitle: "How to Rotate a PDF and Save It Permanently",
    description: "Turn sideways or upside-down PDF pages and keep them turned in every program. Rotate all pages or only the ones you click. Free, with pictures.",
    category: "Change a PDF",
    tags: ["rotate pdf", "turn pdf pages", "save rotated pdf", "sideways pdf"],
    relatedTools: ["rotate-pdf", "organize-pdf", "scan-to-pdf"],
    tool: "rotate-pdf",
    answer: "Open Rotate PDF and choose your file. Turn every page at once, or choose Selected and click only the sideways ones. Press Turn right or Turn left, then Rotate Pages, and download. The pages stay turned in every program.",
    steps: [
      ["Choose a PDF", "Open [Rotate PDF](/tools/rotate-pdf) and choose your file."],
      ["Choose pages and turn them", "Choose All pages, or Selected and click the sideways ones. Then press Turn right, Turn left or Upside down.", "rotate-pdf-turn", "Two chosen pages with the Turn right button ringed"],
      ["Save", "Press Rotate Pages, then Download PDF.", "rotate-pdf-done", "The message Your pages are turned with the Download PDF button ringed"],
    ],
    content: `
## Why the page keeps turning back

Many PDF readers have a rotate button, but it only turns the page on your screen. Close the file and it's sideways again, and so it is for everyone you send it to. This tool writes the change into the file.

## Which way to turn?

If the top of the text points left, press Turn right. If it points right, press Turn left.

A page that is slightly crooked, not a full quarter turn, needs straightening. Use [Scan to PDF](/blog/how-to-scan-documents-to-pdf) with a photo of the page.
`,
    faqs: [
      ["Can I rotate only one page?", "Yes. Choose Selected and click that page."],
      ["Does rotating lower the quality?", "No. The page isn't redrawn, only turned."],
      ["Can I rotate a PDF on my phone?", "Yes, in your phone's browser."],
    ],
  }),

  guide({
    slug: "how-to-add-page-numbers-to-a-pdf",
    title: "How to add page numbers to a PDF",
    seoTitle: "How to Add Page Numbers to a PDF for Free",
    description: "Number the pages of a PDF: choose the place, the style and where to start. Skip the cover, or write Page 1 of 10. Free, with pictures of each step.",
    category: "Change a PDF",
    tags: ["add page numbers to pdf", "number pdf pages", "page x of y pdf"],
    relatedTools: ["add-page-numbers", "merge-pdf", "add-watermark"],
    tool: "add-page-numbers",
    answer: "Open Add Page Numbers and choose your PDF. Pick a position, such as bottom centre, and check the preview. Press Add Page Numbers and download. To write “Page 1 of 10”, type Page {n} of {total} in the What to print box.",
    steps: [
      ["Choose a PDF", "Open [Add Page Numbers](/tools/add-page-numbers) and choose your file."],
      ["Place the number", "Click one of the nine positions. Set the size, colour and margin, and watch the preview.", "add-page-numbers-place", "The bottom centre position ringed, with Page 1 of 8 shown in the preview"],
      ["Add and download", "Press Add Page Numbers, then Download PDF.", "add-page-numbers-done", "The message Page numbers added with the Download PDF button ringed"],
    ],
    content: `
## What to type

| You type | You get |
| --- | --- |
| {n} | 1, 2, 3 |
| Page {n} | Page 1 |
| Page {n} of {total} | Page 1 of 10. The total is the last number printed. |
| {n} / {total} | 1 / 10 |

## Leave the cover without a number

Set From to 2, so nothing is printed on the first page. Then use Start counting at to choose the number the next page shows. Check it in the preview before you save.

## Printing on both sides

Choose Like a book. Choose a position on the right, and the numbers switch sides on facing pages, so they always sit on the outer edge. The first page is a cover is already ticked. Untick it if your document starts on page 1 with no cover.

## If the pages already have numbers

New numbers are added to the page. They don't replace the old ones. [Crop](/blog/how-to-crop-a-pdf) the old ones away first, or put the new ones in a different corner.
`,
    faqs: [
      ["Can I start from a number other than 1?", "Yes. Type it in Start counting at."],
      ["Can I use Roman numerals?", "Not at the moment. Only ordinary numbers are available."],
      ["Can I remove the numbers later?", "They become part of the page, so keep your original file."],
    ],
  }),

  guide({
    slug: "how-to-add-a-watermark-to-a-pdf",
    title: "How to add a watermark to a PDF",
    seoTitle: "How to Add a Watermark to a PDF for Free",
    description: "Put DRAFT, CONFIDENTIAL or your logo across every page of a PDF. Set the size, angle and transparency. Free, and we add no mark of our own. With pictures.",
    category: "Change a PDF",
    tags: ["add watermark to pdf", "watermark pdf free", "confidential stamp pdf", "logo on pdf"],
    relatedTools: ["add-watermark", "edit-pdf", "protect-pdf"],
    tool: "add-watermark",
    answer: "Open Add Watermark and choose your PDF. Type the words, or switch to Image and choose a logo. Set the size, angle and transparency, check the preview, then press Add Watermark and download. The mark goes on every page you choose.",
    steps: [
      ["Choose a PDF", "Open [Add Watermark](/tools/add-watermark) and choose your file."],
      ["Type your words or add a logo", "Write something short, such as DRAFT. Set the font, size, position, transparency and angle. The preview changes as you go.", "add-watermark-words", "The word DRAFT typed in and shown across the page in the preview"],
      ["Add and download", "Press Add Watermark, then Download PDF.", "add-watermark-done", "The message Watermark added with the Download PDF button ringed"],
    ],
    content: `
## Settings that look right

- **Transparency** around 50% or lighter, so the text underneath is easy to read.
- **Angle** of 45 degrees for a warning such as DRAFT, or 0 degrees for a logo in a corner.
- **Behind the page** keeps the mark under the text. If the page is a scan or has a coloured background, choose On top of the page, or the mark will be hidden.

## Words that help the reader

DRAFT, COPY, CONFIDENTIAL, SAMPLE and PAID are understood at a glance. For papers you share with one company, add a name and a purpose, such as "For Alder Bridge rental application only". That makes a copy of your ID harder to misuse.

## What a watermark can't do

It tells people how to treat a document. It doesn't stop them copying it, and some tools can remove a watermark. To stop people opening the file, [add a password](/blog/how-to-password-protect-a-pdf).
`,
    faqs: [
      ["Can I use my logo as a watermark?", "Yes. Switch to Image. A PNG with a see-through background looks best."],
      ["Can I mark only some pages?", "Yes. Set From and To to the pages you want."],
      ["Does BloomPDF add its own watermark?", "No. Only the mark you make is added."],
    ],
  }),

  guide({
    slug: "how-to-crop-a-pdf",
    title: "How to crop a PDF",
    seoTitle: "How to Crop a PDF: Trim Margins Free",
    description: "Trim wide margins or cut a PDF page down to the part you need. Crop one page or all of them. Free, in your browser, with a picture of every step.",
    category: "Change a PDF",
    tags: ["crop pdf", "trim pdf margins", "cut pdf page", "resize pdf page"],
    relatedTools: ["crop-pdf", "edit-pdf", "add-page-numbers"],
    tool: "crop-pdf",
    answer: "Open Crop PDF and choose your file. Drag the frame around the part you want to keep, or type how much to trim from each side. Choose this page or all pages, press Crop PDF and download.",
    steps: [
      ["Choose a PDF", "Open [Crop PDF](/tools/crop-pdf) and choose your file."],
      ["Set the frame", "Drag the edges or corners. For an even trim, type the same percentage in each box. Choose All pages to crop the whole document the same way.", "crop-pdf-frame", "A page with a crop frame around the text and 6 percent trimmed from each side"],
      ["Crop and download", "Press Crop PDF, then Download PDF.", "crop-pdf-done", "The message Your PDF is cropped with the Download PDF button ringed"],
    ],
    content: `
## Cropping hides. It doesn't delete.

This is important if the part you cut off is private. Cropping changes the visible area of the page, but what was outside the frame can still be inside the file, and someone could bring it back. To remove something for good, use [Redact](/blog/how-to-redact-a-pdf).

## Good reasons to crop

- Wide margins make the text tiny on a phone or e-reader.
- Old headers, scanner edges or punch holes look untidy.
- You need one chart from a page. Crop it, then [save it as a picture](/blog/how-to-convert-pdf-to-jpg).

## Before you print

A cropped page is a different size from A4 or Letter. Choose "Fit" in the print window to fill the paper. Leave at least 5 mm of white space around the text, because most printers can't print to the very edge.
`,
    faqs: [
      ["Can I crop all pages at once?", "Yes. Choose All pages, and the same frame is used throughout."],
      ["Can I undo a crop?", "Press Start again before saving. Afterwards, go back to your original file."],
      ["Does cropping make the file smaller?", "Not really, because the hidden part can stay in the file. Use Compress PDF for that."],
    ],
  }),

  guide({
    slug: "how-to-fill-in-and-sign-a-pdf-form",
    title: "How to fill in and sign a PDF form",
    seoTitle: "How to Fill Out and Sign a PDF Form Free",
    description: "Type your answers into a PDF form, tick the boxes, add your signature and send it back. No printing or scanning. Free, with a picture of every step.",
    category: "Sign and protect",
    tags: ["fill out pdf form", "fill and sign pdf", "sign pdf form", "pdf form filler"],
    relatedTools: ["pdf-forms", "edit-pdf", "protect-pdf"],
    tool: "pdf-forms",
    answer: "Open Fill & Sign PDF and choose the form. Type your answers in the list on the right. Clicking a box on the page takes you to its place in the list. Type or draw your signature, press Place signature on page and click the line. Then press Save filled PDF.",
    steps: [
      ["Open the form and fill it in", "Open [Fill & Sign PDF](/tools/pdf-forms) and choose your form. Every box you can fill in is listed on the right, and your answers appear on the page. Click a tick box to tick it.", "pdf-forms-fill", "A room booking form being filled in, with the Full name box ringed"],
      ["Add your signature", "Choose Type and write your name, or Draw and sign with a mouse or finger. Press Place signature on page, then click where it belongs.", "pdf-forms-sign", "The typed signature Amara Osei placed on the signature line"],
      ["Save", "Press Save filled PDF, then download it. Open it once to check before you send it.", "pdf-forms-done", "The finished form with the download button ringed"],
    ],
    content: `
## If the form has no boxes

Some forms are only a picture of a form. The tool tells you so. Use [Add text in the AI PDF editor](/blog/how-to-add-text-to-a-pdf) to type on top of the lines, then [sign it there](/blog/how-to-sign-a-pdf). You can still add a signature here.

## Filling in a form while you edit

If you also need to change the words of the document, fill in the form in the [AI PDF editor](/blog/how-to-edit-a-pdf). Click a box and type.

![The same booking form open in the AI PDF editor, with a name typed in the first box](fill-form-editor)

## What does Flatten form do?

Flatten turns your answers into ordinary page text, so nobody can change them by accident. Turn it on for the final copy you send. Leave it off if you want to come back and change something, and keep that version for yourself.

## Before you send it

- Read it once from top to bottom. A date in the wrong order, such as 03/04, is the most common mistake.
- Give the file a clear name, such as "Osei room booking.pdf".
- If it has your bank details or ID number, [add a password](/blog/how-to-password-protect-a-pdf) and send the password another way.
`,
    faqs: [
      ["Can I save a half-finished form?", "Yes. Leave Flatten form off, save the PDF, and open it here again later. Add your signature last, because it can't be moved once it's saved."],
      ["Is a typed signature accepted?", "For many everyday forms, yes. Some organisations ask for a drawn signature or one in ink, so check their instructions."],
      ["Why can't I type in the form?", "It's probably a scan or a picture. Use Add text in the AI PDF editor."],
      ["Are my answers sent anywhere?", "No. They stay in your browser until you save the file."],
    ],
  }),

  guide({
    slug: "how-to-password-protect-a-pdf",
    title: "How to password protect a PDF",
    seoTitle: "How to Password Protect a PDF for Free",
    description: "Lock a PDF so only people with the password can open it. How to choose a strong password and share it safely. Free, with no upload and with pictures.",
    category: "Sign and protect",
    tags: ["password protect pdf", "encrypt pdf", "lock pdf", "secure pdf"],
    relatedTools: ["protect-pdf", "unlock-pdf", "edit-pdf"],
    tool: "protect-pdf",
    answer: "Open Protect PDF and choose your file. Type a password twice, keep AES-256 selected and press Protect PDF. Download the locked copy. Anyone who opens it must type the password, so send it to them separately.",
    steps: [
      ["Choose a PDF", "Open [Protect PDF](/tools/protect-pdf) and choose your file."],
      ["Type a password", "Type it twice, so a slip of the finger doesn't lock you out. The eye button shows what you typed.", "protect-pdf-password", "The password box ringed in the Protect PDF tool"],
      ["Protect and download", "Press Protect PDF, download the file, then open it once to check the password works.", "protect-pdf-done", "The locked PDF ready, with the download button ringed"],
    ],
    content: `
## Choose a password that holds up

Length matters most. Four unrelated words, such as "lantern-orbit-maple-seven", are easier to remember and harder to guess than "P@ss1". Avoid birthdays and names, because they are the first things people try.

**We can't recover it.** The password isn't stored or sent anywhere. Write it down somewhere safe, and keep an unlocked copy for yourself.

## Share the password another way

If you email the PDF, don't put the password in the same email. Say it on the phone, or send it by text message.

## Two kinds of protection

- **A password to open** encrypts the file. Without it, nobody can read the pages.
- **Restrictions** on printing, copying or editing are a request. Most programs respect them, but not all do. Don't rely on them to keep something secret.

AES-256 is the stronger choice and works in current PDF readers. Choose AES-128 only if someone tells you the file won't open in an old program. [This article](/blog/pdf-security-password-protection-encryption) explains the difference.
`,
    faqs: [
      ["Can I protect a PDF without Adobe Acrobat?", "Yes. This tool does it in your browser, free."],
      ["What if I forget the password?", "There is no way for us to get it back. Use your original, unlocked file."],
      ["Can I remove the password later?", "Yes, if you know it. Use Unlock PDF."],
      ["Does the other person need special software?", "No. Browsers, phones and normal PDF readers ask for the password and open the file."],
    ],
  }),

  guide({
    slug: "how-to-unlock-a-pdf",
    title: "How to remove a password from a PDF",
    seoTitle: "How to Remove a Password From a PDF",
    description: "Tired of typing the password every time you open a PDF? If you know it, save a copy without it. Free, in your browser, with pictures of each step.",
    category: "Sign and protect",
    tags: ["remove password from pdf", "unlock pdf", "decrypt pdf"],
    relatedTools: ["unlock-pdf", "protect-pdf", "merge-pdf"],
    tool: "unlock-pdf",
    answer: "Open Unlock PDF, choose the locked file and type its password. Press Unlock PDF and download the copy, which opens without asking. You need to know the password: this tool doesn't guess or break it.",
    steps: [
      ["Choose the locked PDF", "Open [Unlock PDF](/tools/unlock-pdf) and choose your file."],
      ["Type its password", "Type the password you normally use to open it. It stays in your browser.", "unlock-pdf-password", "The password box ringed in the Unlock PDF tool"],
      ["Unlock and download", "Press Unlock PDF, then download the copy.", "unlock-pdf-done", "The unlocked PDF ready, with the download button ringed"],
    ],
    content: `
## If you don't know the password

Ask the person or company that sent it. Banks and payroll companies often use a pattern, such as your date of birth or the last digits of an account, and explain it in the email that came with the file.

A well-chosen password on a modern PDF can't realistically be broken, and websites that promise to do it are best avoided.

## If it opens but won't print or copy

Then it has restrictions, not an opening password. Choose the file here. If the tool says No password needed, press Unlock PDF and it saves a copy without them. Only change files you own or have permission to change.

## Keep it safe afterwards

The unlocked copy can be read by anyone who gets it. Store it somewhere private, and send the locked version when you share it.
`,
    faqs: [
      ["Is it legal to unlock a PDF?", "Removing a password from your own file is normally fine. Unlocking someone else's file without permission may not be."],
      ["Does unlocking change the document?", "No. The pages stay the same. Only the lock is removed."],
      ["Can I unlock several files at once?", "No, one at a time."],
    ],
  }),

  guide({
    slug: "how-to-make-a-scanned-pdf-searchable",
    title: "How to make a scanned PDF searchable",
    seoTitle: "How to Make a Scanned PDF Searchable (OCR)",
    description: "Turn a scan into a PDF you can search and copy from, using free OCR in ten languages. Tips for better results, and a picture of every step.",
    category: "Read scanned pages",
    tags: ["ocr pdf", "searchable pdf", "scanned pdf to text", "copy text from scan"],
    relatedTools: ["ocr-pdf", "scan-to-pdf", "pdf-to-word", "edit-pdf"],
    tool: "ocr-pdf",
    answer: "Open OCR PDF and choose your scan. Pick the language it's written in, keep Searchable PDF selected and press Read the text. The new PDF looks the same, but you can search it and copy from it. Choose Text only if you just want the words.",
    steps: [
      ["Choose a scan", "Open [OCR PDF](/tools/ocr-pdf) and choose your file."],
      ["Pick the language", "This matters more than anything else. The wrong language turns é into e and mixes up letters.", "ocr-pdf-language", "The language menu ringed, with English chosen"],
      ["Read and download", "Press Read the text. You'll see how sure it is of what it read. Then download.", "ocr-pdf-done", "Garden club notes read with 95% confidence, with the Download PDF button ringed"],
    ],
    content: `
## Languages

English, French, German, Spanish, Italian, Portuguese, Japanese, Chinese (Simplified), Korean and Arabic. The first time you use one, your browser downloads its language file, so you need to be online.

## Get better results

- Scan at 300 dots per inch. More rarely helps.
- Turn on Straighten if the page was scanned a little crooked.
- Leave Automatic on. It makes faint print easier to read, and doesn't change how your page looks.
- Try a long document on a few pages first. Press Custom and type their numbers. The new PDF has only those pages, so run it again on all of them when you're happy.

## What the confidence number means

It's the software's own guess at how well it read the page. The clean example above got 95%. Under about 80%, expect several mistakes per paragraph. Even at 95%, check names, dates and amounts.

## After that

- [Change words in the scan](/blog/how-to-edit-a-scanned-pdf).
- [Turn it into a Word file](/blog/how-to-convert-pdf-to-word).
- Read [how OCR works](/blog/ocr-explained-make-scanned-pdfs-searchable).
`,
    faqs: [
      ["Is OCR free here?", "Yes, with no page limit per day. Long documents take longer, because your own device does the work."],
      ["Does it read handwriting?", "Not reliably. It's made for printed text."],
      ["Will the page look different?", "No. The words go into an invisible layer over a picture of the page. Very fine detail can look slightly softer than in the original."],
      ["Is my scan uploaded?", "No. The reading software is downloaded to your browser and runs there."],
    ],
  }),
];
