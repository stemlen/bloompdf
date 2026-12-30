import { guide, type BlogPost } from "./types";

const to = "Turn a file into a PDF";
const from = "Turn a PDF into something else";

/** Guides for the tools that turn files into PDFs and back. */
export const convertGuides: BlogPost[] = [
  guide({
    slug: "how-to-convert-jpg-to-pdf",
    title: "How to convert JPG photos to PDF",
    seoTitle: "How to Convert JPG to PDF (One or Many)",
    description: "Put one or many photos into a single PDF, in the order you choose. Works with JPG, PNG, WebP, GIF and BMP. Free, with nothing uploaded, in pictures.",
    category: to,
    tags: ["jpg to pdf", "photo to pdf", "png to pdf", "image to pdf"],
    relatedTools: ["jpg-to-pdf", "scan-to-pdf", "compress-pdf"],
    tool: "jpg-to-pdf",
    answer: "Open JPG to PDF, choose your pictures and drag them into order. Choose how they fit the page, press Convert to PDF and download. Each picture gets a page of its own, and you can add up to 30.",
    steps: [
      ["Choose your pictures", "Open [JPG to PDF](/tools/jpg-to-pdf) and choose them all at once."],
      ["Put them in order", "Drag them, or use the arrows. On the right, choose how they fit the page, which way round it is and how wide the border is.", "jpg-to-pdf-order", "Three landscape photos in a row with a move arrow ringed"],
      ["Convert and download", "Press Convert to PDF, then download.", "jpg-to-pdf-done", "The finished PDF with the download button ringed"],
    ],
    content: `
## How should the picture fit?

- **Whole picture** shows everything, with white space if the shape doesn't match the page.
- **Fill the page** covers the space inside the border, but the edges may be cut off. Set the border to No margin to fill the whole page.
- **Actual size** doesn't stretch small pictures, so they stay sharp.

## Photos of documents

If the photo shows a paper page, use [Scan to PDF](/blog/how-to-scan-documents-to-pdf). It cuts away the table and straightens the page.

## iPhone photos (HEIC)

iPhones often save photos as HEIC, which this tool doesn't open. In Photos, tap Share, then Options, and choose Most Compatible to send a JPG. To take JPGs from now on, go to Settings, Camera, Formats and choose Most Compatible.

## If the PDF is too big for email

Phone photos are large. Ten of them can make a 40 MB file. [Compress the PDF](/blog/how-to-compress-a-pdf) afterwards.
`,
    faqs: [
      ["Can I put several photos in one PDF?", "Yes, up to 30 at a time. Each one gets its own page."],
      ["Can I put two photos on one page?", "Not with this tool. Add them to a page in the AI PDF editor with Add image."],
      ["Will my photos lose quality?", "Not in a way you would notice. If you need a small file, compress it afterwards."],
    ],
  }),

  guide({
    slug: "convert-word-to-pdf-preserve-formatting",
    title: "How to convert Word to PDF and keep the formatting",
    seoTitle: "How to Convert Word to PDF, Keep Formatting",
    description: "Turn a Word document into a PDF. The way that keeps every font and colour, and what to use when you don't have Word. Free, with pictures.",
    category: to,
    tags: ["word to pdf", "docx to pdf", "convert word to pdf", "keep formatting"],
    relatedTools: ["word-to-pdf", "pdf-to-word", "compress-pdf", "edit-pdf"],
    tool: "word-to-pdf",
    answer: "Open Word to PDF, choose your .docx file and press Convert to PDF. Headings, lists, tables, bold text and pictures are kept, but special fonts, text colours and centring are not. If you have Word, save as PDF from Word itself for an exact match. Use this tool when you don't.",
    steps: [
      ["Choose your Word file", "Open [Word to PDF](/tools/word-to-pdf) and choose a file that ends in .docx."],
      ["Check the settings", "From document uses A4, Letter or Legal to match your file, with its margins. You can also add page numbers.", "word-to-pdf-settings", "A Word file ready to convert, with the Convert to PDF button ringed"],
      ["Convert and check", "Press Convert to PDF. Look through the pages, then download.", "word-to-pdf-done", "The converted pages with the download button ringed"],
    ],
    content: `
## If you have Word, start there

Word knows exactly how your document should look. On Windows, choose File, Save As, then PDF. On a Mac, choose File, Save As, then PDF in the File Format list. In Google Docs, choose File, Download, PDF Document.

Use the tool here when someone sent you a .docx and you don't have Word, or when you're on a borrowed computer.

## What changes

This tool rebuilds the document from its text and structure. That means:

- **Kept:** headings, paragraphs, lists, tables, bold, italics, pictures and web links.
- **Simplified:** the whole document uses one clear font. Text colours, special sizes and centring are lost, and lines may break in new places.
- **Text boxes** become ordinary paragraphs.
- **Comments** are left out. Tracked changes are shown as if you had accepted them all.

## An older .doc file

This tool opens .docx only. Open the .doc in Word, LibreOffice or Google Docs, save it as .docx, then convert it.

## Spotted a typo in the PDF?

If the PDF was made in Word, [fix the text in the PDF](/blog/how-to-edit-text-in-a-pdf). If it was made with this tool, correct the Word file and convert it again, because its pages are pictures with searchable text on top.
`,
    faqs: [
      ["Can I convert Word to PDF without Word?", "Yes. The tool reads the .docx file in your browser, so you don't need Word."],
      ["Are links kept?", "Yes, web links and email links in the text can be clicked in the PDF."],
      ["Can people edit the PDF?", "A PDF is harder to change than a Word file, but it's not locked. Add a password if you need to control who opens it."],
      ["Is my document uploaded?", "No. It's converted on your device."],
    ],
  }),

  guide({
    slug: "how-to-convert-powerpoint-to-pdf",
    title: "How to convert PowerPoint to PDF",
    seoTitle: "How to Convert PowerPoint to PDF for Free",
    description: "Turn slides into a PDF with one page per slide, with or without speaker notes. No PowerPoint needed. What gets left out, and how to check. With pictures.",
    category: to,
    tags: ["powerpoint to pdf", "pptx to pdf", "slides to pdf"],
    relatedTools: ["powerpoint-to-pdf", "pdf-to-powerpoint", "compress-pdf"],
    tool: "powerpoint-to-pdf",
    answer: "Open PowerPoint to PDF and choose your .pptx file. Pick Standard or High quality, turn on speaker notes if you want them, and press Convert to PDF. Each slide becomes a page, except hidden ones. Animations, video, charts and SmartArt are left out.",
    steps: [
      ["Choose a presentation", "Open [PowerPoint to PDF](/tools/powerpoint-to-pdf) and choose a file that ends in .pptx."],
      ["Choose the quality", "Standard makes a smaller file. High is crisper on paper. Include speaker notes adds a notes page after each slide that has some.", "powerpoint-to-pdf-settings", "The High quality option ringed for a presentation called Volunteer day"],
      ["Convert and check", "Press Convert to PDF, look at each slide, then download.", "powerpoint-to-pdf-done", "The finished PDF with the download button ringed"],
    ],
    content: `
## Slides with charts or SmartArt

This tool can't draw charts and SmartArt. If your slides have them, export from PowerPoint itself: choose File, Save As, then PDF. In Google Slides, choose File, Download, PDF Document. If you only have the file here, ask the sender for a PDF.

## Slides that build up step by step

Animations become one still page with everything showing. If a slide has things on top of each other, make a copy of it for each step before you convert.

## Printing handouts

You don't need to print one slide per sheet. In the print window, choose 2, 4 or 6 pages per sheet.
`,
    faqs: [
      ["Can I convert without PowerPoint?", "Yes. The file is read in your browser."],
      ["Do videos work in the PDF?", "No. A PDF page shows a still picture at most. Write the video's web address on the slide instead."],
      ["Does it open old .ppt files?", "No. Save them as .pptx first."],
    ],
  }),

  guide({
    slug: "how-to-convert-excel-to-pdf",
    title: "How to convert Excel to PDF without cutting off columns",
    seoTitle: "Excel to PDF Without Cutting Off Columns",
    description: "Turn a spreadsheet into neat PDF pages. Fit wide tables to the width of the page, choose which sheets to include and show gridlines. Free, with pictures.",
    category: to,
    tags: ["excel to pdf", "xlsx to pdf", "fit excel on one page pdf"],
    relatedTools: ["excel-to-pdf", "pdf-to-excel", "merge-pdf"],
    tool: "excel-to-pdf",
    answer: "Open Excel to PDF and choose your .xlsx file. Tick the sheets you want and keep Fit columns to page width on, so wide tables aren't cut off at the side. Choose Landscape for very wide sheets, press Convert to PDF and download.",
    steps: [
      ["Choose a spreadsheet", "Open [Excel to PDF](/tools/excel-to-pdf) and choose a file that ends in .xlsx."],
      ["Choose sheets and fit", "Untick the sheets you don't want. Fit columns to page width keeps the whole table across one page.", "excel-to-pdf-sheets", "Two sheets ticked and the Fit columns to page width switch ringed"],
      ["Convert and check", "Press Convert to PDF. Zoom in to make sure the numbers are easy to read, then download.", "excel-to-pdf-done", "The finished PDF with the download button ringed"],
    ],
    content: `
## If the text comes out tiny

Fitting twenty columns on one page makes them small. Try these in order:

1. Choose Landscape.
2. Hide columns the reader doesn't need, in Excel, then convert again.
3. Turn off Fit columns to page width. The columns that don't fit run on to extra pages, which you can lay side by side.

## Before you convert

- Untick private sheets. Hidden sheets are never included.
- Very long sheets stop at 3,000 rows, and the tool tells you if that happens.
- Formulas become plain numbers in the PDF. Nobody can see how you worked them out.
`,
    faqs: [
      ["Can I convert only one sheet?", "Yes. Untick the others."],
      ["Are charts included?", "No, and neither are pictures. If your sheet has them, export it from Excel with File, Save As, PDF."],
      ["Can I turn the PDF back into a spreadsheet?", "Yes, with PDF to Excel, but you get numbers and not formulas."],
    ],
  }),

  guide({
    slug: "how-to-save-a-web-page-as-pdf",
    title: "How to save a web page as a PDF",
    seoTitle: "How to Save a Web Page as a PDF (HTML to PDF)",
    description: "Two free ways to turn a web page into a PDF: straight from your browser, or from a saved HTML file with more control. With pictures of the steps.",
    category: to,
    tags: ["html to pdf", "save web page as pdf", "webpage to pdf"],
    relatedTools: ["html-to-pdf", "markdown-to-pdf", "edit-pdf"],
    tool: "html-to-pdf",
    answer: "For a page you're looking at, press Ctrl+P (⌘P on a Mac) and choose Save as PDF. For an HTML file or HTML code, open HTML to PDF, add the file or paste the code, choose the paper size and press Convert to PDF.",
    steps: [
      ["Choose your HTML", "Open [HTML to PDF](/tools/html-to-pdf). Choose a saved .html file, or press Paste code."],
      ["Set up the page", "Choose the paper size, direction and margins. The preview shows the content. The page breaks appear in the PDF.", "html-to-pdf-preview", "A recipe page in the preview with the A4 paper size ringed"],
      ["Convert and download", "Press Convert to PDF, then download.", "html-to-pdf-done", "The finished PDF with the download button ringed"],
    ],
    content: `
## The quick way, for any page you can see

| Browser | What to do |
| --- | --- |
| Chrome or Edge | Ctrl+P (⌘P), then Destination: Save as PDF |
| Firefox | Ctrl+P (⌘P), then Destination: Save to PDF |
| Safari on a Mac | File, Export as PDF |
| iPhone | Share, Options, PDF, then Save to Files |

Turn on your browser's reader view first, if it has one. It takes away menus and adverts.

## When to use the HTML tool

- You have an .html file, such as an exported report, a receipt or an email.
- You wrote the HTML and want a clean document.
- You want page numbers and set margins.

You can't type a web address here. Fetching a page needs a server, and this site doesn't have one that sees your files. You can save a page with Ctrl+S (⌘S on a Mac) and open it here, but it may lose its design and pictures. For most pages, Save as PDF in your browser works better.
`,
    faqs: [
      ["Why are pictures missing from my PDF?", "A saved page keeps its pictures in separate files, and the tool sees only one. Use Save as PDF in your browser for that page instead."],
      ["Do scripts run?", "No. They are switched off, for safety. Content that a script adds won't appear."],
      ["Can I select the text in the PDF?", "Yes. You can select, search and copy it, in any alphabet, and web links work. Each page is a picture with the text laid over it."],
    ],
  }),

  guide({
    slug: "how-to-convert-markdown-to-pdf",
    title: "How to convert Markdown to PDF",
    seoTitle: "How to Convert Markdown to PDF for Free",
    description: "Turn a .md file into a well-set PDF, with tables, code, task lists and diagrams. Five styles and a live preview. Free, in your browser, with pictures.",
    category: to,
    tags: ["markdown to pdf", "md to pdf", "readme to pdf", "mermaid to pdf"],
    relatedTools: ["markdown-to-pdf", "html-to-pdf", "text-to-pdf"],
    tool: "markdown-to-pdf",
    answer: "Open Markdown to PDF and open your .md file or paste the text. The preview updates as you type. Pick a style, set the page size in Page setup and press Download PDF. Headings, tables, lists and code are kept.",
    steps: [
      ["Open or write your Markdown", "Open [Markdown to PDF](/tools/markdown-to-pdf). Press Open file, paste your text, or start from a template."],
      ["Pick a style", "Choose from five styles. Page setup has paper size, direction and margins.", "markdown-to-pdf-write", "Markdown on the left, the finished page on the right, and the Style menu ringed"],
      ["Download", "Press Download PDF.", "markdown-to-pdf-save", "The Download PDF button ringed above the preview"],
    ],
    content: `
## A quick reminder of Markdown

| You type | You get |
| --- | --- |
| \`# Title\` | A large heading |
| \`**word**\` | Bold text |
| \`- item\` | A bullet point |
| \`1. item\` | A numbered list |
| \`- [ ] task\` | A tick box |
| \`> words\` | A quotation |

Tables use the | sign between columns, with a row of dashes under the headings.

## Diagrams

Mermaid diagrams are drawn too. Put the diagram in a code block marked mermaid, and it appears in the preview. You need to be online for these.

## Getting good page breaks

The preview is one long page, so look through the PDF after you download it. If a heading lands at the bottom of a page, a slightly different margin often fixes it.
`,
    faqs: [
      ["Can I convert a GitHub README?", "Yes. Open the README.md file. Pictures with a relative path won't show, because the tool sees only that one file."],
      ["Is my text saved online?", "No. It stays in your browser."],
      ["Can I search and copy text in the PDF?", "Yes, in any alphabet. Web links work too."],
    ],
  }),

  guide({
    slug: "how-to-convert-text-to-pdf",
    title: "How to convert a text file to PDF",
    seoTitle: "How to Convert Text to PDF (TXT to PDF)",
    description: "Paste text or open a .txt file and save it as a neat PDF. Choose the font, size, spacing and paper. Works with many alphabets. Free, with pictures.",
    category: to,
    tags: ["text to pdf", "txt to pdf", "notepad to pdf"],
    relatedTools: ["text-to-pdf", "markdown-to-pdf", "word-to-pdf"],
    tool: "text-to-pdf",
    answer: "Open Text to PDF and type, paste or open a .txt file. Choose a font, size, line spacing and paper size, then press Create PDF and download. Long text runs on to as many pages as it needs.",
    steps: [
      ["Add your text", "Open [Text to PDF](/tools/text-to-pdf). Type or paste your text, or press Open .txt file."],
      ["Choose how it looks", "Serif suits letters, Sans suits notes, and Mono keeps code and columns lined up. Then set the size, spacing, margins and paper.", "text-to-pdf-style", "A letter in the text box with the Serif font ringed"],
      ["Create and download", "Press Create PDF, then download.", "text-to-pdf-done", "The finished PDF with the download button ringed"],
    ],
    content: `
## A letter that looks right

Try Serif, 12 points, line spacing 1.5 and Normal margins. Leave a blank line between paragraphs. Turn page numbers off for a one-page letter.

## When you want headings or bold words

Plain text has no styles. Use [Markdown to PDF](/blog/how-to-convert-markdown-to-pdf), where # makes a heading and stars make bold, or write it in a word processor.

## Fixing strange symbols

The tool reads modern text files and old Windows ones. If you still see wrong letters, the file uses another old format. Open it in a text editor, choose Save As, pick UTF-8, and try again.
`,
    faqs: [
      ["Can people copy text from the PDF?", "Yes, in any alphabet."],
      ["Is there a length limit?", "Files can be up to 100 MB, which is far more than any book."],
      ["Can I add a signature?", "Yes. Open the finished PDF in the editor and use Sign."],
    ],
  }),

  guide({
    slug: "how-to-convert-pdf-to-jpg",
    title: "How to convert a PDF to JPG or PNG",
    seoTitle: "How to Convert PDF to JPG or PNG Free",
    description: "Save PDF pages as pictures for a slide, a chat or a website. Which format and resolution to pick, explained simply. Free, no sign-up, with pictures.",
    category: from,
    tags: ["pdf to jpg", "pdf to png", "pdf to image", "save pdf page as picture"],
    relatedTools: ["pdf-to-jpg", "jpg-to-pdf", "extract-pages"],
    tool: "pdf-to-jpg",
    answer: "Open PDF to JPG and choose your PDF. Pick JPG for a small file or PNG for sharp text, set the resolution to 150 for screens or 300 for print, and press Convert to JPG or Convert to PNG. One page downloads as a picture, and several arrive in a ZIP file.",
    steps: [
      ["Choose a PDF", "Open [PDF to JPG](/tools/pdf-to-jpg) and choose your file."],
      ["Pick the format and quality", "Choose JPG or PNG, then the resolution. Choose pages lets you save only the ones you need.", "pdf-to-jpg-format", "The JPG option ringed, with resolution choices below"],
      ["Convert and download", "Press Convert to JPG or Convert to PNG, then download your pictures.", "pdf-to-jpg-done", "The finished pictures with the download button ringed"],
    ],
    content: `
## JPG or PNG?

- **JPG** for pages with photos, and when size matters.
- **PNG** for text, charts and screenshots. The edges stay crisp, but the file is bigger. White areas may be see-through, so on a dark background use JPG.

## Which resolution?

| Use | Resolution |
| --- | --- |
| A quick look or a chat | 72 |
| Slides, websites and email | 150 |
| Zooming in, or large screens | 220 |
| Printing | 300 |

At 150, an A4 page becomes a picture about 1240 pixels wide.

## Opening the ZIP file

On Windows, right-click it and choose Extract All. On a Mac, double-click it. On an iPhone, tap it in Files.

## If you only want one photo from a page

This tool saves whole pages. To take out one picture, open the PDF in the editor and see [how to remove an image](/blog/how-to-replace-or-remove-an-image-in-a-pdf), which also lets you download it.
`,
    faqs: [
      ["Can I convert just one page?", "Yes. Choose pages, then type its number."],
      ["Why is the text blurry?", "The resolution was too low. Try 300, or choose PNG."],
      ["Can people still copy the text?", "No. It becomes a picture. Keep the PDF if they need the words."],
    ],
  }),

  guide({
    slug: "how-to-convert-pdf-to-word",
    title: "How to convert a PDF to Word",
    seoTitle: "How to Convert PDF to Word (Editable, Free)",
    description: "Turn a PDF into a Word document you can edit, with its tables, pictures and fonts. What to check, and what to do with scans. Free, with pictures.",
    category: from,
    tags: ["pdf to word", "pdf to docx", "convert pdf to word", "editable word"],
    relatedTools: ["pdf-to-word", "ocr-pdf", "edit-pdf", "word-to-pdf"],
    tool: "pdf-to-word",
    answer: "Open PDF to Word, choose your PDF and press Convert to Word. You get a .docx file that looks like the PDF, with text, tables and pictures you can edit. For scans, run OCR first. For a small change, it's quicker to edit the PDF itself.",
    steps: [
      ["Choose a PDF", "Open [PDF to Word](/tools/pdf-to-word) and choose your file. It works best when you can select the words in it."],
      ["Convert it", "Press Convert to Word. There is nothing to set up. Fonts, colours, tables, pictures and page breaks are kept.", "pdf-to-word-start", "A rental agreement ready to convert, with the Convert to Word button ringed"],
      ["Download and check", "Open the file in Word, Pages or Google Docs, and compare it with the PDF.", "pdf-to-word-done", "The finished Word file with the download button ringed"],
    ],
    content: `
## What you get

- **Text** as real paragraphs, in the same fonts, sizes and colours. If you don't have a font, Word shows a similar one.
- **Tables** as Word tables, so you can add rows and change figures.
- **Pictures** in their places, at full quality.
- **Form answers** as ordinary text. The empty boxes themselves aren't kept.

This is the same converter as in the AI PDF editor. If you want to change the PDF first, use the Word choice in the editor's [download menu](/blog/how-to-save-an-edited-pdf).

## Why it's never perfect

A PDF stores letters and their positions. It doesn't store "this is a table" or "this is a heading", so a converter has to work that out from how the page looks. Letters, reports, price lists and contracts do well. Magazine layouts, forms and maths may need tidying.

## Do you need Word at all?

To fix a date or a name, [edit the text in the PDF](/blog/how-to-edit-text-in-a-pdf). You keep the exact layout and skip two conversions.

## Scanned PDFs

A scan has no text to convert, so its pages go into Word as pictures. Run [OCR](/blog/how-to-make-a-scanned-pdf-searchable) first.
`,
    faqs: [
      ["Is PDF to Word free?", "Yes, with no page limit and no account."],
      ["Will the fonts be the same?", "Yes, by name. If a font isn't on your computer, Word shows a similar one, and lines may break in new places."],
      ["Can I open the file in Google Docs?", "Yes. Upload the .docx to Google Drive and open it with Google Docs."],
      ["Can I convert a PDF with a password?", "Unlock it first, using its password."],
    ],
  }),

  guide({
    slug: "how-to-convert-pdf-to-powerpoint",
    title: "How to convert a PDF to PowerPoint",
    seoTitle: "How to Convert PDF to PowerPoint for Free",
    description: "Turn each page of a PDF into a slide that looks exactly the same, with the text in the notes. What you can and can't edit afterwards. With pictures.",
    category: from,
    tags: ["pdf to powerpoint", "pdf to pptx", "pdf to slides"],
    relatedTools: ["pdf-to-powerpoint", "powerpoint-to-pdf", "pdf-to-jpg"],
    tool: "pdf-to-powerpoint",
    answer: "Open PDF to PowerPoint, choose your PDF and press Convert to PowerPoint. Every page becomes a slide with a picture of the page, so it looks the same. The words on the slide can't be edited, but the page's text can be copied into the speaker notes.",
    steps: [
      ["Choose a PDF", "Open [PDF to PowerPoint](/tools/pdf-to-powerpoint) and choose your file."],
      ["Choose the quality", "Standard suits most screens. High is better for a projector. Copy page text to speaker notes keeps the words within reach.", "pdf-to-powerpoint-quality", "The Standard slide quality ringed"],
      ["Convert and download", "Press Convert to PowerPoint, then download the .pptx file.", "pdf-to-powerpoint-done", "The finished presentation with the download button ringed"],
    ],
    content: `
## What you can do with the slides

- Present a PDF from PowerPoint, Keynote or Google Slides.
- Add your own text, arrows and slides around the pages.
- Reorder pages, or leave some out.

## If you need to change the words

The slides are pictures, so you can't click into the text. You have two choices:

1. [Edit the PDF first](/blog/how-to-edit-text-in-a-pdf), then convert it.
2. Copy the words from the speaker notes into a new text box.

The AI PDF editor also has a PowerPoint choice under [More formats](/blog/how-to-save-an-edited-pdf). It rebuilds the text so you can edit it, but the layout may shift.

## Tall pages on wide slides

A4 and Letter pages are upright, and slides are wide. For a talk, it often looks better to [crop](/blog/how-to-crop-a-pdf) the part you need and [save it as a picture](/blog/how-to-convert-pdf-to-jpg).
`,
    faqs: [
      ["Can I edit the text on the slides?", "No, each slide is a picture. The text is in the speaker notes, if you left that setting on."],
      ["Does it work with Google Slides?", "Yes. Upload the .pptx to Google Drive and open it there."],
      ["Why is the file large?", "Every slide holds a picture. Choose Light for a smaller file."],
    ],
  }),

  guide({
    slug: "how-to-convert-pdf-to-excel",
    title: "How to convert a PDF to Excel",
    seoTitle: "How to Convert PDF to Excel: Tables, Numbers",
    description: "Turn the tables in a PDF into a spreadsheet with real numbers you can add up. How to check the columns, and what to do with scans. Free, with pictures.",
    category: from,
    tags: ["pdf to excel", "pdf table to excel", "pdf to xlsx", "extract table from pdf"],
    relatedTools: ["pdf-to-excel", "excel-to-pdf", "ocr-pdf"],
    tool: "pdf-to-excel",
    answer: "Open PDF to Excel and choose a PDF with a table. Press Convert to Excel. Each table gets its own sheet, with one entry per cell and amounts you can add up. Download the .xlsx file and check the columns against the PDF before you use the figures.",
    steps: [
      ["Choose a PDF with tables", "Open [PDF to Excel](/tools/pdf-to-excel) and choose your file. It works best when you can select the numbers."],
      ["Check the settings", "Convert numbers turns 1,234.50 and 12% into numbers Excel can use. Codes that start with zero, such as 00123, stay as they are. Only the tables leaves out the text around them. Turn it off if you want everything. Put everything on one sheet joins all the tables.", "pdf-to-excel-options", "A plant sale price list with the Convert numbers switch ringed"],
      ["Convert and check", "Press Convert to Excel, then download and compare.", "pdf-to-excel-done", "The finished spreadsheet with the download button ringed"],
    ],
    content: `
## Check it in one minute

1. Count the rows in the PDF and in the spreadsheet.
2. Add up a column with =SUM() and compare it with the total printed in the PDF. If they match, that column is very likely right.
3. Look at the last column and the widest row. Mistakes usually show up there.

## Tables that convert badly

- Two rows of headings, or merged cells.
- Text that wraps on to a second line inside a cell.
- Columns set very close together.

These usually need a few minutes of tidying in Excel. If the tool finds no table at all, it puts every line of text in rows and tells you.

## Bank statements and scans

A PDF downloaded from your bank normally has real text and works well. A scanned statement is a picture, so run [OCR](/blog/how-to-make-a-scanned-pdf-searchable) first and check every amount. A misread digit is easy to miss.

Many banks also let you download a CSV file, which opens in Excel with no conversion at all.
`,
    faqs: [
      ["Will I get the formulas?", "No. A PDF has only the results. You can add formulas again in Excel."],
      ["Why are my numbers stored as text?", "Convert numbers was off, or the numbers use a format it didn't recognise. In Excel, select them and choose Convert to Number."],
      ["Can I open the file in Google Sheets?", "Yes. It's a normal .xlsx file."],
    ],
  }),

  guide({
    slug: "how-to-convert-pdf-to-pdfa",
    title: "How to convert a PDF to PDF/A",
    seoTitle: "How to Convert PDF to PDF/A for Archiving",
    description: "Prepare a PDF for an archive, court or university that asks for PDF/A. Which version to choose, and how to check the result. Free, with pictures.",
    category: from,
    tags: ["pdf to pdfa", "pdf/a", "archive pdf", "pdf/a-2b"],
    relatedTools: ["pdf-to-pdfa", "compress-pdf", "protect-pdf"],
    tool: "pdf-to-pdfa",
    answer: "Open PDF to PDF/A and choose your file. Keep PDF/A-2b unless you were told to use another version, press Convert to PDF/A and download. If an office needs strict PDF/A, check the result with the free veraPDF program before you send it.",
    steps: [
      ["Choose a PDF", "Open [PDF to PDF/A](/tools/pdf-to-pdfa) and choose your file. Remove any password first, because PDF/A doesn't allow one."],
      ["Choose the version", "PDF/A-2b suits most uses. Choose 1b if the rules say so, or 3b if the file must carry attachments.", "pdf-to-pdfa-level", "The PDF/A-2b option ringed"],
      ["Convert and download", "Press Convert to PDF/A, then download.", "pdf-to-pdfa-done", "The finished PDF/A file with the download button ringed"],
    ],
    content: `
## What PDF/A is for

PDF/A is a kind of PDF made to look the same in fifty years. It must carry everything it needs, such as fonts and colour information, and it can't rely on scripts, passwords or websites. Archives, courts and universities ask for it.

## Know the limits

This tool prepares your file by adding what the format asks for. It doesn't certify the result. The usual problem is a font that isn't stored inside the original PDF, and that can't be added afterwards.

To check, use veraPDF, a free program made for this. If it reports missing fonts, go back to the original document. In Word, choose File, Save As, PDF, then Options, and tick PDF/A compliant.

For the background, read [the complete guide to PDF/A](/blog/complete-guide-to-pdf-a-archival-format).
`,
    faqs: [
      ["What is the difference between PDF and PDF/A?", "PDF/A is stricter. It must contain its own fonts and colours, and can't use passwords or scripts, so it stays readable for a long time."],
      ["Which version should I choose?", "The one your archive or court names. If they don't say, PDF/A-2b is a safe choice."],
      ["Can I edit a PDF/A file?", "Yes, but it may stop being valid PDF/A afterwards. Make your changes first, then convert."],
    ],
  }),
];
