import { guide, type BlogPost } from "./types";

const category = "Edit a PDF";
const date = "2026-12-25";

/** Editing a PDF with what you have. Facts about other programs were read on their makers' help pages on 25 December 2026. */
export const deviceGuides: BlogPost[] = [
  guide({
    slug: "how-to-edit-a-pdf-without-adobe-acrobat",
    title: "How to edit a PDF without Adobe Acrobat",
    seoTitle: "How to Edit a PDF Without Adobe Acrobat (Free)",
    description: "Four free ways to edit a PDF without paying for Acrobat: in your browser, in Word, in Google Docs or on a Mac. What each can and can't change.",
    category,
    date,
    tags: ["edit pdf without adobe", "adobe acrobat alternative", "free pdf editor", "edit pdf"],
    relatedTools: ["edit-pdf", "pdf-to-word", "pdf-forms"],
    answer: "Open the PDF in BloomPDF's AI PDF editor in your browser, click the words you want to change and type. It's free, with no account and no watermark. For rewriting whole pages, turn the PDF into Word instead. Acrobat isn't needed for either.",
    steps: [
      ["Open the PDF", "Go to editor.bloompdf.app and press Choose a PDF. There is nothing to install.", "edit-pdf-start", "The editor's start page with the Choose a PDF button ringed"],
      ["Click the words and type", "The new words take the font, size and colour of the old ones. Press Enter when you're done.", "edit-text-type", "The text of a heading being changed on the page"],
      ["Download", "Press Download. The result is an ordinary PDF that opens in any program, Adobe Reader included."],
    ],
    content: `
## Four free ways, compared

| Way | Good for | Not good for |
| --- | --- | --- |
| BloomPDF in a browser | Changing words, pictures, pages, signing | Very long rewrites |
| [Microsoft Word](/blog/how-to-edit-a-pdf-in-word-or-google-docs) | Rewriting plain text pages | Keeping an exact layout |
| [Google Docs](/blog/how-to-edit-a-pdf-in-word-or-google-docs) | Getting the text out to work on together | Tables, columns and footnotes |
| [Preview on a Mac](/blog/how-to-edit-a-pdf-on-a-mac) | Signing, notes, joining files | Changing existing words |

## Isn't Adobe's own online editor free?

It is, for adding things: comments, text boxes, highlights and a signature. Adobe says the free version [doesn't edit existing text](https://www.adobe.com/acrobat/online/pdf-editor.html). For that you need a paid plan.

## When Acrobat is worth paying for

- Your company sends PDFs round for review with shared comments.
- You prepare files for a printing company, which asks for certain settings.
- You need tools for making documents accessible, every day.

If that isn't you, start with something free. See [the best PDF editors of 2027](/blog/best-pdf-editors-2027) for ten choices with prices.

## Already paying for Acrobat?

Look at the end date before you cancel. Yearly plans that are paid by the month can carry a fee if you stop early.
`,
    faqs: [
      ["Can I edit a PDF for free without Adobe?", "Yes. BloomPDF changes text, pictures and pages in your browser, with no account and no watermark."],
      ["Will people with Adobe Reader be able to open it?", "Yes. You download a normal PDF."],
      ["Do I have to install anything?", "Not for BloomPDF or Google Docs. Word is a program or a subscription, and Preview comes with a Mac."],
    ],
  }),

  guide({
    slug: "how-to-edit-a-pdf-on-windows",
    title: "How to edit a PDF on Windows 10 or 11",
    seoTitle: "How to Edit a PDF on Windows 11 or 10 for Free",
    description: "Edit text, pictures and pages in a PDF on a Windows PC, free and with nothing to install. Plus what Microsoft Edge and Word can and can't do with a PDF.",
    category,
    date,
    tags: ["edit pdf windows", "edit pdf windows 11", "free pdf editor", "microsoft edge pdf"],
    relatedTools: ["edit-pdf", "pdf-to-word", "pdf-forms"],
    answer: "Open Edge or Chrome, go to editor.bloompdf.app and choose your PDF. Click a line to change it, then press Download. Microsoft Edge on its own can highlight, draw, add text and fill in simple forms, but use an editor for words that are already on the page.",
    steps: [
      ["Open the editor in your browser", "In Edge, Chrome or Firefox, go to editor.bloompdf.app. Drag the PDF from File Explorer into the box, or press Choose a PDF.", "edit-pdf-start", "The editor's start page with the Choose a PDF button ringed"],
      ["Make your changes", "Click any line to change it. The other tools are in the row at the top, each with its name.", "edit-pdf-toolbar", "A PDF open in the editor with the toolbar at the top"],
      ["Press Download", "Find the new PDF in your Downloads folder. Your original isn't changed.", "edit-pdf-download", "The edited PDF with the Download button ringed"],
    ],
    content: `
## What is already on your PC?

- **Microsoft Edge** opens PDFs by itself. It can highlight, draw, add text and fill in basic forms.
- **Microsoft Word**, if you have it, opens a PDF as a converted copy that you can rewrite. The page may look different. See [editing a PDF in Word](/blog/how-to-edit-a-pdf-in-word-or-google-docs).

## Useful keys

| Keys | What they do |
| --- | --- |
| Ctrl + Z | Undo |
| Ctrl + F | Find, and [replace](/blog/how-to-find-and-replace-in-a-pdf) |
| Ctrl + A | Choose all the words in the line you're editing |
| Windows + Shift + S | Take a picture of part of the screen, to paste on the page |

## Want a program instead?

If you edit PDFs every day or have no internet, install one. PDFgear is free, and PDF-XChange Editor is popular on Windows. We compare them in [the best PDF editors of 2027](/blog/best-pdf-editors-2027). Download programs only from the maker's own website.

## The PDF opens in the wrong program

Right-click the file, choose Open with, then Choose another app. Pick the program you want and choose Always.
`,
    faqs: [
      ["Does Windows 11 have a built-in PDF editor?", "It has Microsoft Edge, which marks up PDFs and fills in simple forms. For changing words that are already on the page, use an editor."],
      ["Can I edit a PDF in Notepad or Paint?", "No. Notepad shows code, and Paint doesn't open PDFs."],
      ["Does it work on an older PC?", "Yes, with an up-to-date browser. Very large PDFs are slower on a computer with little memory."],
    ],
  }),

  guide({
    slug: "how-to-edit-a-pdf-on-a-mac",
    title: "How to edit a PDF on a Mac",
    seoTitle: "How to Edit a PDF on a Mac for Free (Text Too)",
    description: "Preview on a Mac signs, marks up and joins PDFs, but can't change the text. How to edit the words for free in Safari or Chrome, with pictures.",
    category,
    date,
    tags: ["edit pdf mac", "preview edit pdf", "edit pdf text mac", "free pdf editor"],
    relatedTools: ["edit-pdf", "pdf-forms", "merge-pdf"],
    answer: "To sign, highlight or add notes, open the PDF in Preview, which comes with your Mac. Preview can't change words that are already there. For that, open editor.bloompdf.app in Safari or Chrome, click the line, type and press Download. Both are free.",
    steps: [
      ["Open the PDF in your browser", "Go to editor.bloompdf.app in Safari, Chrome or Firefox. Drag the PDF from Finder into the box.", "edit-pdf-start", "The editor's start page with the Choose a PDF button ringed"],
      ["Click a line and type", "Press Enter to finish. ⌘Z takes back a mistake, and ⌘F finds a word.", "edit-text-type", "The text of a heading being changed on the page"],
      ["Press Download", "The new PDF goes to your Downloads folder. You can open it in Preview to check it.", "edit-pdf-download", "The edited PDF with the Download button ringed"],
    ],
    content: `
## Preview or an editor?

| Job | Preview | AI PDF editor |
| --- | --- | --- |
| Sign, highlight, add a note | Yes | Yes |
| Fill in a form | Yes | Yes |
| Join files, move pages | Yes | Yes |
| Change existing words | [No](https://support.apple.com/guide/preview/annotate-a-pdf-prvw11580/mac) | Yes |
| Replace a picture | No | Yes |
| Translate or rewrite a page | No | Yes, with Ask AI |

## Quick jobs in Preview

- **Sign:** press the Markup button, then the Sign button. You can sign on the trackpad or hold a signed paper up to the camera.
- **Join two PDFs:** open one, choose View > Thumbnails, and drag the other file into the list.
- **Keep the original:** choose File > Duplicate first, because Preview saves as you go.

## A black box in Preview may not hide anything

A black shape drawn over text can leave the text underneath, where it can be copied. To take words out for good, [redact them](/blog/how-to-redact-a-pdf).

## On an iPad or iPhone

The editor works there too. See [how to edit a PDF on your phone](/blog/how-to-edit-a-pdf-on-your-phone).
`,
    faqs: [
      ["Can I edit PDF text in Preview?", "No. Apple says you can't edit the text of a PDF in Preview. You can add notes and text boxes on top."],
      ["Is there a free PDF editor for Mac?", "Yes. BloomPDF works in Safari, Chrome and Firefox. PDFgear is a free program you can install."],
      ["Can Pages open a PDF?", "Pages can place a PDF as a picture on a page, but it doesn't let you edit the text in it. Turn the PDF into a Word file and open that in Pages."],
    ],
  }),

  guide({
    slug: "how-to-edit-a-pdf-in-word-or-google-docs",
    title: "How to edit a PDF in Word or Google Docs",
    seoTitle: "How to Edit a PDF in Word or Google Docs",
    description: "Both Word and Google Docs can open a PDF and let you change it. How to do it, what gets lost on the way, and when to edit the PDF itself instead.",
    category,
    date,
    tags: ["edit pdf in word", "edit pdf google docs", "pdf to word", "edit pdf"],
    relatedTools: ["pdf-to-word", "word-to-pdf", "edit-pdf"],
    answer: "In Word, choose File > Open and pick the PDF. In Google Drive, right-click the PDF and choose Open with > Google Docs. Both make a converted copy, which works best for plain text. If the layout matters, edit the PDF itself or use a PDF to Word converter first.",
    steps: [
      ["In Word: open the PDF", "Choose File > Open and pick the PDF. Word tells you it will make a copy you can edit. Press OK. This works in Word 2016 and later on a computer."],
      ["In Google Docs: upload it first", "Put the PDF in Google Drive. Right-click it and choose Open with > Google Docs. Google recommends files of 2 MB or less."],
      ["Change it, then save as PDF", "In Word, choose File > Save As and pick PDF. In Google Docs, choose File > Download > PDF Document. Compare the result with the original before you send it."],
    ],
    content: `
## What gets lost

- **Word** says this works best with PDFs that are mostly text. A brochure or a page with many pictures may not look the same, and lines can break in other places.
- **Google Docs** keeps bold, text size and line breaks. Google says lists, tables, columns and footnotes [are not likely to be detected](https://support.google.com/drive/answer/176692).

## Keep more of the layout

Our [PDF to Word](/blog/how-to-convert-pdf-to-word) tool makes a .docx with the tables, pictures and fonts. Open that file in Word or Google Docs. It's free, and the converting happens on your own device.

![A PDF turned into a Word file, with its heading, picture and text kept](pdf-to-word-done)

## Or leave it as a PDF

| You want to | Use |
| --- | --- |
| Fix a word, a date or a price | [Edit the PDF itself](/blog/how-to-edit-text-in-a-pdf) |
| Keep the page exactly as it is | [Edit the PDF itself](/blog/how-to-edit-a-pdf) |
| Rewrite whole pages | Word |
| Write it together with other people | Google Docs |
| Translate it and keep the layout | [Ask AI in the editor](/blog/how-to-translate-a-pdf) |

## A note on private papers

A PDF opened in Google Docs is stored in your Google Drive. For papers you'd rather keep on your own computer, use Word on that computer or an editor that works on your device.
`,
    faqs: [
      ["Why does my PDF look wrong in Word?", "Word rebuilds the page from pieces, because a PDF doesn't store paragraphs or tables. The more design a page has, the more can move."],
      ["Can I edit a scanned PDF in Google Docs?", "Google Docs tries to read the text in it. For a page that keeps its look, make the scan readable first and edit it in a PDF editor."],
      ["Is it free?", "Google Docs is free with a Google account. Word needs a licence or a subscription. BloomPDF is free without an account."],
    ],
  }),
];
