import { guide, type BlogPost } from "./types";

const category = "Edit a PDF";

/** Guides for the AI PDF editor at editor.bloompdf.app. */
export const editorGuides: BlogPost[] = [
  guide({
    slug: "how-to-edit-a-pdf",
    title: "How to edit a PDF for free",
    seoTitle: "How to Edit a PDF for Free (With Pictures)",
    description: "Change words, add pictures, sign, highlight and rearrange pages in a PDF. A step-by-step guide with pictures. Free, with no account and nothing to install.",
    category,
    tags: ["edit pdf", "ai pdf editor", "free pdf editor", "edit pdf online"],
    relatedTools: ["edit-pdf", "pdf-forms", "organize-pdf", "compress-pdf"],
    tool: "edit-pdf",
    answer: "Open the PDF in BloomPDF's AI PDF editor, click the words you want to change and type. Use the toolbar to add text, pictures, highlights or a signature, then press Download. It is free, works in your web browser, and your file stays on your device.",
    steps: [
      ["Open your PDF", "Go to editor.bloompdf.app and press Choose a PDF, or drag the file into the box. No PDF to hand? Press Try it with a sample.", "edit-pdf-start", "BloomPDF's AI PDF editor start page with the Choose a PDF button ringed"],
      ["Pick what you want to do", "The tools are in a row at the top, each with its name underneath. Edit text is already on, so you can click any line and type. Your pages are on the left, and settings for the tool you're using are on the right.", "edit-pdf-toolbar", "A PDF open in the editor, with the Edit text tool ringed in the toolbar"],
      ["Save your copy", "Press Download. You get a new PDF with your changes. The file you started with isn't touched.", "edit-pdf-download", "The edited PDF with the Download button ringed at the top right"],
    ],
    content: `
## What do you want to change?

Each job has its own short guide with pictures.

| I want to… | Tool | Guide |
| --- | --- | --- |
| Fix a word, date or price | Edit text | [Edit text in a PDF](/blog/how-to-edit-text-in-a-pdf) |
| Write something new on the page | Add text | [Add text to a PDF](/blog/how-to-add-text-to-a-pdf) |
| Change the font, size or colour | Edit text | [Change the font in a PDF](/blog/how-to-change-the-font-in-a-pdf) |
| Change a word everywhere | Find and replace | [Find and replace in a PDF](/blog/how-to-find-and-replace-in-a-pdf) |
| Add a logo or photo | Add image | [Add an image to a PDF](/blog/how-to-add-an-image-to-a-pdf) |
| Swap or remove a picture | Select | [Replace or remove an image](/blog/how-to-replace-or-remove-an-image-in-a-pdf) |
| Mark important lines | Highlight | [Highlight a PDF](/blog/how-to-highlight-a-pdf) |
| Draw an arrow or a box | Draw | [Draw on a PDF](/blog/how-to-draw-on-a-pdf) |
| Sign it | Sign | [Sign a PDF](/blog/how-to-sign-a-pdf) |
| Make words clickable | Link | [Add a link to a PDF](/blog/how-to-add-a-link-to-a-pdf) |
| Remove private details | Redact | [Redact a PDF](/blog/how-to-redact-a-pdf) |
| Add pages from another file | Pages panel | [Insert pages into a PDF](/blog/how-to-insert-pages-into-a-pdf) |
| Tell an AI what to change | Ask AI | [Edit a PDF with AI](/blog/how-to-edit-a-pdf-with-ai) |
| Put it in another language | Ask AI | [Translate a PDF](/blog/how-to-translate-a-pdf) |
| Make a form to fill in | Forms | [Make a fillable PDF](/blog/how-to-make-a-fillable-pdf-form) |
| Take off a DRAFT stamp | Watermark | [Remove a watermark](/blog/how-to-remove-a-watermark-from-a-pdf) |
| Edit a scan | Recognize Text | [Edit a scanned PDF](/blog/how-to-edit-a-scanned-pdf) |
| Do it on a phone | All of them | [Edit a PDF on your phone](/blog/how-to-edit-a-pdf-on-your-phone) |

## If you make a mistake

Press the curved Undo arrow at the top, or Ctrl+Z (⌘Z on a Mac). You can go back several steps. Until you press Download, the words under the file name say "Changes not downloaded", so you always know whether your work is saved.

If you reload the page by accident, your file and nearly all your changes come back. The last few seconds may be missing, and changes to a PDF with a password don't come back, so download often. When you finish on a shared computer, press the back arrow at the top left. That closes the file and clears it from the browser.

## Why editing a PDF is harder than editing a Word file

A PDF is closer to a printed page than to a document. It records where each letter sits, not which sentence it belongs to. That is why it looks the same everywhere, and also why a long new sentence won't push the rest of the page down the way it does in Word.

For small changes, edit the PDF. If you are rewriting whole pages, [turn it into a Word file](/blog/how-to-convert-pdf-to-word) first, make your changes there, then [save it as a PDF again](/blog/convert-word-to-pdf-preserve-formatting).

## What to check before you send it

- Read each line you changed at 100% zoom or larger.
- Open the downloaded file once, to see what the other person will see.
- If you covered something private, use [Redact](/blog/how-to-redact-a-pdf). A drawn box only hides it.
`,
    faqs: [
      ["Can I edit a PDF for free?", "Yes. BloomPDF's AI PDF editor is free, with no account, no watermark on your file and no trial that runs out."],
      ["Is my PDF uploaded to a server?", "No. The page downloads the editor to your browser, and your browser does the work. The one exception is Ask AI: if you turn it on and use it, the text of the pages it reads is sent to an AI service."],
      ["Do I need Adobe Acrobat to edit a PDF?", "No. Acrobat is one of many programs that can do it. Any PDF editor that can change existing text will work."],
      ["Why can't I click the text in my PDF?", "The page is probably a scan, which is a picture of text. Press Recognize Text (OCR) in the panel on the right first, then click the words. It reads one page at a time."],
      ["Can I edit a PDF that has a password?", "Yes, if you know the password. The editor asks for it when you open the file."],
    ],
  }),

  guide({
    slug: "how-to-edit-text-in-a-pdf",
    title: "How to edit text in a PDF",
    seoTitle: "How to Edit Text in a PDF: Click, Type, Save",
    description: "Fix a typo, a date or a price in a PDF by clicking the line and typing. Keeps the font and layout. Free, in your browser, with a picture of every step.",
    category,
    tags: ["edit pdf text", "change text in pdf", "edit pdf", "fix typo in pdf"],
    relatedTools: ["edit-pdf", "pdf-to-word", "ocr-pdf"],
    answer: "Open the PDF in BloomPDF's AI PDF editor and click the line you want to change. A box appears around it with a cursor inside. Type your change, press Enter, then press Download. The font, size and position stay as they were.",
    steps: [
      ["Click the line", "Open your PDF at editor.bloompdf.app. The Edit text tool is already on. Click the words you want to change, and a box appears around that line.", "edit-text-click", "The heading Trail report 2026 selected in the editor with a box around it"],
      ["Type your change", "Use the keyboard as you would in any document: click to move the cursor, or press Ctrl+A (⌘A on a Mac) to select the whole line and type over it.", "edit-text-type", "The heading now reads Trail report 2027 while it is being edited"],
      ["Press Enter, then download", "Enter finishes the line. If it isn't right, press Undo at the top. When you're happy, press Download.", "edit-text-done", "The finished heading on the page, with the Undo button ringed"],
    ],
    content: `
## When the new words are longer

A PDF places each line on its own, so text doesn't move down to make room. If your new line is longer than the old one:

- Shorten the wording a little. This nearly always looks best.
- Lower the size by a point in the panel on the right.
- Put the extra words on their own line with [Add text](/blog/how-to-add-text-to-a-pdf).

## When the letters look different

PDFs often carry only the letters they use. If a file was made without a "7" in that font, nobody can type a matching "7". The editor picks a close font and tells you if a letter can't be shown at all. Choosing a similar font for the whole line in the right-hand panel usually hides the difference.

## Filling in repeated rows

Working on a table or a list? Click a line, then press Duplicate Line Below, under More in the panel on the right. Change the words in the copy and carry on.

## When you should use Word instead

If you need to rewrite paragraphs, move sections around or change every page, [convert the PDF to Word](/blog/how-to-convert-pdf-to-word). For one wording change that appears many times, [find and replace](/blog/how-to-find-and-replace-in-a-pdf) is faster.
`,
    faqs: [
      ["Can I change text in a PDF without converting it to Word?", "Yes. The editor changes the text in the PDF itself, so there is nothing to convert."],
      ["Is the old text really gone?", "Yes. We checked a downloaded file: the new words were in it and the old words weren't. To remove private information, use the Redact tool, which is made for that job."],
      ["Why does nothing happen when I click the text?", "The page may be a scan. Press Recognize Text (OCR) on the right, wait a few seconds, then click again. It reads only the page you're on."],
      ["Can I type in Hindi or other languages?", "Hindi works. Arabic and Hebrew aren't handled correctly yet, and some other scripts have no font in the editor. It warns you when a letter can't be shown."],
    ],
  }),

  guide({
    slug: "how-to-add-text-to-a-pdf",
    title: "How to add text to a PDF",
    seoTitle: "How to Add Text to a PDF for Free",
    description: "Write anywhere on a PDF: a note, a date, an extra paragraph. Add a text box, style it and move it into place. Free, with no sign-up and a picture of each step.",
    category,
    tags: ["add text to pdf", "type on pdf", "pdf text box", "write on pdf"],
    relatedTools: ["edit-pdf", "pdf-forms", "add-page-numbers"],
    answer: "Open the PDF in BloomPDF's AI PDF editor, choose Add text and click where the words should go. Type, then set the font, size and colour in the panel on the right. Click elsewhere to finish, and drag the box to move it. Press Download to save.",
    steps: [
      ["Click where the text should go", "Open your PDF, choose Add text in the toolbar and click an empty spot. Start typing. Press Enter for a new line.", "add-text-box", "A new text box on a rental agreement, with two lines typed in it"],
      ["Make it match", "While the box is open, the panel on the right has the font, size, bold, colour, line spacing and lists. Pick the closest font and match the size of the text around it.", "add-text-style", "The Bold button ringed in the options panel while the text box is being edited"],
      ["Move it into place and save", "Click away from the box to finish. Drag it to move it, or click it again to change it. Then press Download.", "add-text-done", "The finished text on the page below the last paragraph"],
    ],
    content: `
## Matching the text that's already there

Click a line of the original text with the Edit text tool first. The panel shows its font and size. A text box has three fonts: Helvetica, Times New Roman and Courier. Pick the closest one and set the same size. Helvetica looks almost the same as Arial, so it suits most business documents.

## Good uses for a text box

- Writing answers on a form that has no boxes to click. If yours does have them, [fill it in directly](/blog/how-to-fill-in-and-sign-a-pdf-form).
- Adding a date, a reference number or "Paid" to an invoice.
- Adding a missing line to a letter.
- Making a numbered or bulleted list on a page with space left.

If you want the same words on every page, such as DRAFT, use a [watermark](/blog/how-to-add-a-watermark-to-a-pdf). For numbers at the bottom of each page, use [page numbers](/blog/how-to-add-page-numbers-to-a-pdf).
`,
    faqs: [
      ["Can I type on a PDF that isn't a form?", "Yes. Add text puts words anywhere on any page, whether or not the PDF was made to be filled in."],
      ["Can I move the text after typing it?", "Yes. Click away to finish typing, then drag the box. Click it once more to change the words or the style."],
      ["How do I delete a text box?", "Click the box, then press the small red cross on its corner. Undo brings it back."],
      ["Will other people see my text?", "Yes. It becomes part of the page, so it shows in every PDF reader and on paper."],
    ],
  }),

  guide({
    slug: "how-to-change-the-font-in-a-pdf",
    title: "How to change the font, size and colour in a PDF",
    seoTitle: "How to Change the Font in a PDF (Size, Colour)",
    description: "Change the font, text size, colour, bold or alignment of any line in a PDF. Click the line, choose a style, download. Free and shown step by step in pictures.",
    category,
    tags: ["change font in pdf", "pdf font size", "pdf text color", "edit pdf"],
    relatedTools: ["edit-pdf", "pdf-to-word"],
    answer: "Click the line in BloomPDF's AI PDF editor and select its words with Ctrl+A (⌘A on a Mac). In the panel on the right, choose a new font, size or colour, then press Enter. Press Download to save the PDF.",
    steps: [
      ["Select the line", "Open your PDF and click the text. Press Ctrl+A, or ⌘A on a Mac, to select the whole line. Its current font and size appear on the right.", "change-font-options", "A selected heading with the Font menu ringed in the options panel"],
      ["Choose the new look", "Pick a font from the list, change the size with the plus and minus buttons, and press a colour. You see the change on the page straight away.", "change-font-color", "The heading in blue Times New Roman, with the blue colour button ringed"],
      ["Finish and save", "Press Enter to finish the line. Repeat for other lines, then press Download.", "change-font-done", "The rental agreement with its restyled heading"],
    ],
    content: `
## One line at a time

The editor styles the line you clicked. A PDF doesn't record that ten headings belong together, so there is no "change all headings" button. For a few lines this is quick. To restyle a whole document, [convert it to Word](/blog/how-to-convert-pdf-to-word), change the styles there and save it as a PDF again.

## Choosing sizes that are easy to read

- Body text: 10 to 12 points on paper.
- Headings: about one and a half times the body size.
- For readers with low vision, 14 points or more, in black or very dark text.

Pale grey text may look smart on your screen and vanish on an office printer. If in doubt, go darker.

## Finding out which font a PDF uses

Click any line with Edit text on. The Font menu on the right shows the font, or a close match. In Adobe Acrobat Reader you can also open File, Properties, Fonts to see the names stored in the file.
`,
    faqs: [
      ["Can I make text bold in a PDF?", "Yes. Select the line, then press B in the panel on the right. Italic and underline are next to it."],
      ["Can I change the font of the whole PDF at once?", "Not in the editor. Convert the PDF to Word, change the font there, then turn it back into a PDF."],
      ["Can I use any colour?", "Yes. Use one of the ready colours, or type a colour code such as #1E3A8A."],
      ["Why did the line get wider?", "Fonts have different widths at the same size. Lower the size slightly until the line fits."],
    ],
  }),

  guide({
    slug: "how-to-find-and-replace-in-a-pdf",
    title: "How to find and replace words in a PDF",
    seoTitle: "How to Find and Replace Text in a PDF",
    description: "Change a name, date or word everywhere in a PDF at once. Find every match, replace one or all of them, and check the result. Free guide with pictures.",
    category,
    tags: ["find and replace pdf", "search pdf", "replace text in pdf", "edit pdf"],
    relatedTools: ["edit-pdf", "ocr-pdf"],
    answer: "Open the PDF in BloomPDF's AI PDF editor and press Ctrl+F (⌘F on a Mac). Type the word to find and the word to put in its place, then press Replace for one match or Replace All for every page. Check the pages, then press Download.",
    steps: [
      ["Find the word", "Press the magnifying glass at the top, or Ctrl+F. Type the word. The number of matches is shown beside it, and the arrows take you from one to the next.", "find-replace-find", "The Find and replace box with the word tenant typed in"],
      ["Type the new word", "Fill in the second box. Replace changes the match you're looking at. Replace All changes every one in the document.", "find-replace-replace", "The Replace All button ringed, with the new word renter filled in"],
      ["Check the result", "Look through the pages before you download. Undo takes everything back if it isn't what you wanted.", "find-replace-done", "The document after replacing, where Tenant at the start of a line became renter in small letters"],
    ],
    content: `
## Watch the capital letters

Look closely at the last picture. We replaced "tenant" with "renter", and "Tenant" at the top became "renter" with a small r. By default the search ignores capitals, and the new word goes in exactly as you typed it.

To avoid this, press **Aa** in the search box to match capitals. Replace "Tenant" with "Renter" first, then "tenant" with "renter".

## Search for whole phrases

Short words hide inside longer ones. Replacing "rent" would also change "current". Search for a longer piece, such as "monthly rent", or step through the matches and press Replace on the ones you want.

## When a word isn't found

- The page may be a scan. Press "Recognize text to search it" at the bottom of the search box, then search again.
- Some PDFs store each word separately. If a phrase isn't found, search for one word of it.
- The word may be split over two lines. Search for one half of it.
- The words may be part of a picture, such as a logo.
`,
    faqs: [
      ["Can I replace a word on every page at once?", "Yes. Replace All changes every match in the document in one go."],
      ["Can I undo Replace All?", "Yes. Press Undo at the top, or Ctrl+Z."],
      ["Is this safe for removing private names?", "It removes the text it finds, but it can miss names inside pictures or split across lines. Use the Redact tool for private details, then search the finished file to check."],
    ],
  }),

  guide({
    slug: "how-to-add-an-image-to-a-pdf",
    title: "How to add an image to a PDF",
    seoTitle: "How to Add an Image or Logo to a PDF",
    description: "Put a logo, photo or stamp on a PDF page. Choose the picture, drag it into place, resize it and save. Free, in your browser, with pictures of each step.",
    category,
    tags: ["add image to pdf", "insert picture pdf", "add logo to pdf", "edit pdf"],
    relatedTools: ["edit-pdf", "add-watermark", "jpg-to-pdf"],
    answer: "Open the PDF in BloomPDF's AI PDF editor and press Add image. Choose a picture, drag it to where it belongs and pull the bottom-right corner to resize it. Press Download to save the PDF with the picture in it.",
    steps: [
      ["Press Add image", "Open your PDF, go to the page you want and press Add image in the toolbar. Choose a picture from your device. You can also drag a picture on to the page, or paste one.", "add-image-button", "The Add image button ringed in the toolbar"],
      ["Drag it into place", "Move the picture by dragging it. Pull the bottom-right corner to change its size, evenly in both directions so it doesn't stretch. The buttons beside it turn it or delete it.", "add-image-place", "A logo placed at the top right corner of a rental agreement"],
      ["Save", "Press Download. The picture is now part of the page."],
    ],
    content: `
## Choosing a picture that prints well

A picture can look fine on screen and soft on paper. As a rough guide, it needs about 300 pixels for each inch it covers. A logo that is 2 inches wide should be at least 600 pixels wide.

- **PNG** suits logos, because the edges stay sharp.
- **JPG** suits photos, because the file stays smaller.

The editor puts white behind see-through pictures. On white paper you won't notice. On a coloured area, the logo will sit in a white box.

## The same logo on every page

Add image puts the picture on one page. To repeat it on all of them, use the image option in [Add Watermark](/blog/how-to-add-a-watermark-to-a-pdf), and set the transparency to suit.

## If the file gets too big

Large photos make large PDFs. Press the arrow beside Download and choose Smaller PDF, or [compress the file](/blog/how-to-compress-a-pdf) afterwards.
`,
    faqs: [
      ["Can I add a photo to a PDF for free?", "Yes. There is no charge, no account and no mark added to your file."],
      ["Can I put my picture behind the text?", "Use Add Watermark for that. It has a choice to place the image behind the page."],
      ["Can I add several pictures?", "Yes. Add them one at a time and place each one."],
      ["I want to turn photos into a PDF. Is that the same thing?", "No. Use JPG to PDF for that. It makes a new PDF with one picture on each page."],
    ],
  }),

  guide({
    slug: "how-to-replace-or-remove-an-image-in-a-pdf",
    title: "How to replace or remove an image in a PDF",
    seoTitle: "How to Replace or Remove an Image in a PDF",
    description: "Swap an old logo or photo in a PDF for a new one, or delete it. The rest of the page stays where it is. Free, with a picture of every step.",
    category,
    tags: ["replace image in pdf", "remove image from pdf", "delete picture pdf", "edit pdf"],
    relatedTools: ["edit-pdf", "pdf-to-jpg"],
    answer: "Open the PDF in BloomPDF's AI PDF editor and click the picture. Press Replace Image to put another one in the same place, or Delete to take it off the page. Deleted pictures go to a bin, so you can bring them back.",
    steps: [
      ["Click the picture", "Open your PDF and click the image. A blue frame appears around it, and its settings open on the right.", "replace-image-select", "A landscape picture selected in the editor, with the Replace Image button ringed"],
      ["Replace it", "Press Replace Image and choose the new picture. It takes the same position and size as the old one.", "replace-image-done", "The same page with a different landscape picture in the same place"],
      ["Or remove it", "Press Delete (Save to Bin) instead. The picture leaves the page and waits in the Removed Images list, where Restore brings it back.", "replace-image-bin", "The page without its picture, and the Restore button ringed in the Removed Images list"],
    ],
    content: `
## Keep the shape the same

The new picture fills the space of the old one. If the old one was wide and the new one is tall, it will look stretched. Crop the new picture to a similar shape before you add it.

## If clicking selects nothing

Some things that look like pictures aren't. Charts and logos are often drawn from lines and shapes. Choose Select and try clicking the shape, because you may be able to delete it. If not, use [Redact](/blog/how-to-redact-a-pdf) on the whole area. It leaves a black bar, so make your new picture big enough to cover it.

On a scanned page, the whole page is one picture. Selecting it selects everything.

## Saving a picture out of a PDF

After you delete a picture, the Removed Images list has a Download button that saves it to your device. To save whole pages as pictures, use [PDF to JPG](/blog/how-to-convert-pdf-to-jpg).
`,
    faqs: [
      ["Will the text move when I delete a picture?", "No. Everything else stays where it was, and the space is left empty."],
      ["Can I get a deleted picture back?", "Yes. Press Undo, or press Restore in the Removed Images list."],
      ["Can I change a logo on every page?", "Replace it on one page, then look at the others. In many PDFs every page shares one copy of the logo, so they all change together. If yours doesn't, repeat it on each page."],
    ],
  }),

  guide({
    slug: "how-to-highlight-a-pdf",
    title: "How to highlight text in a PDF",
    seoTitle: "How to Highlight Text in a PDF for Free",
    description: "Highlight lines in a PDF with one click, in any colour you like. Works on scans too. Free, in your browser, with nothing to install. Shown in pictures.",
    category,
    tags: ["highlight pdf", "highlight text in pdf", "annotate pdf", "mark up pdf"],
    relatedTools: ["edit-pdf", "ocr-pdf"],
    answer: "Open the PDF in BloomPDF's AI PDF editor, choose Highlight and click a line of text to mark it. Drag instead to highlight freely, which also works on scans. Pick a colour on the right, then press Download.",
    steps: [
      ["Choose Highlight", "Open your PDF and press Highlight in the toolbar. Pick a colour and thickness on the right.", "highlight-tool", "The Highlight tool ringed in the toolbar, with colours in the panel on the right"],
      ["Click a line, or drag", "One click marks the whole line. For part of a line, or for a scan, hold the mouse button and drag across the words.", "highlight-done", "Two lines of a paragraph highlighted in yellow"],
      ["Save", "Press Download. The highlights show in any PDF reader."],
    ],
    content: `
## Removing a highlight

Choose Erase and drag over it. Clear all drawings on this page removes every highlight and drawing from the page at once. Undo works too.

## Making highlights useful later

- Give each colour a meaning: yellow for key points, pink for questions, green for things to do.
- Mark a phrase, not a paragraph. If everything is yellow, nothing stands out.
- Print a test page before a meeting. Pale colours can disappear in black and white, and a [drawn box](/blog/how-to-draw-on-a-pdf) may work better.
`,
    faqs: [
      ["Can I highlight a scanned PDF?", "Yes. Drag across the words. Clicking a line only works when the page has real text."],
      ["Will other people see my highlights?", "Yes. They are saved in the PDF and show in other readers."],
      ["Can I highlight on my phone?", "Yes. Open the editor in your phone's browser and choose Highlight."],
    ],
  }),

  guide({
    slug: "how-to-draw-on-a-pdf",
    title: "How to draw on a PDF",
    seoTitle: "How to Draw on a PDF: Arrows, Boxes, Pen",
    description: "Draw freehand, or add arrows, lines, boxes and circles to a PDF. Choose a colour and thickness, erase mistakes and save. Free guide with pictures.",
    category,
    tags: ["draw on pdf", "add arrow to pdf", "add shapes to pdf", "annotate pdf"],
    relatedTools: ["edit-pdf", "add-watermark"],
    answer: "Open the PDF in BloomPDF's AI PDF editor and choose Draw. Pick the pen, line, arrow, rectangle or circle on the right, then drag on the page. Use Erase to rub out mistakes, and press Download to save.",
    steps: [
      ["Pick a shape", "Open your PDF and press Draw. On the right, choose the freehand pen, a line, an arrow, a rectangle or a circle, then a colour and size.", "draw-shapes", "The Draw panel with the arrow shape ringed"],
      ["Drag on the page", "Hold the mouse button and drag. For an arrow, start at the tail and let go where it should point. For a box, drag from one corner to the opposite one.", "draw-done", "A red arrow pointing at the sun in a picture and a red box around a paragraph"],
      ["Rub out mistakes", "Choose Erase and drag over what you want to remove, or press Clear all drawings on this page. Then press Download.", "draw-erase", "The Erase tool ringed in the toolbar"],
    ],
    content: `
## Which shape to use

- **Arrow** to point at one thing.
- **Rectangle** to show which part of the page you mean.
- **Freehand pen** for ticks, circles around words and quick sketches.
- **Line** to underline or cross out.

Pair a shape with a few words from [Add text](/blog/how-to-add-text-to-a-pdf). "Is this date right?" beside an arrow saves an email.

## A box doesn't hide anything

A drawn box sits on top of the page. The words underneath are still in the file and can be copied out. To remove private details for good, use [Redact](/blog/how-to-redact-a-pdf).
`,
    faqs: [
      ["Can I draw with my finger or a stylus?", "Yes. Open the editor on your phone or tablet, choose Draw, close the options and draw on the page."],
      ["Can I sign with the pen?", "You can, but the Sign tool is better. It saves your signature so you can use it again, and lets you move and resize it."],
      ["Do drawings print?", "Yes, they are part of the downloaded PDF."],
    ],
  }),

  guide({
    slug: "how-to-sign-a-pdf",
    title: "How to sign a PDF",
    seoTitle: "How to Sign a PDF Online for Free",
    description: "Type, draw or upload your signature, place it on the line and download the signed PDF. Free, no account, no printing. Every step shown in pictures.",
    category,
    tags: ["sign pdf", "electronic signature", "add signature to pdf", "esign pdf free"],
    relatedTools: ["edit-pdf", "pdf-forms", "protect-pdf"],
    answer: "Open the PDF in BloomPDF's AI PDF editor, choose Sign and press Create signature. Type your name, draw it or upload a photo of it, then click the page where it should go. Press Download and send the signed PDF back.",
    steps: [
      ["Create your signature", "Open your PDF, press Sign, then Create signature. Draw with a mouse, finger or pen, or press Type and pick a handwriting style for your name. Upload takes a picture of your signature on paper.", "sign-create", "The Create signature window with the name Amara Osei typed in a handwriting style"],
      ["Save it to your list", "Press Save to library. Your signature appears on the right, ready to use on this and other documents in the same browser.", "sign-library", "The saved signature in the panel on the right"],
      ["Place it on the line", "Click the signature, then click the page, or drag it there. Move it, pull the bottom-right corner to resize it, then press Download.", "sign-placed", "The signature placed on the signature line at the bottom of the agreement"],
    ],
    content: `
## Is a typed or drawn signature valid?

In many countries, including the United States, the United Kingdom, India and the members of the European Union, an electronic signature can be accepted for most everyday agreements. Some documents are treated differently. Wills, property transfers and court papers often need ink, a witness or a special certificate. If you aren't sure, ask the person who sent you the document. This is general information, not legal advice.

## Signature and digital certificate: the difference

- An **electronic signature** is your name on the page. It shows that you agreed.
- A **digital signature** also uses a certificate. It lets others check who signed and whether the file has changed since.

The editor does both. If you have a certificate file, open Digital certificates in the Sign panel. Most people never need one.

## Keep your signature safe

Your saved signature stays in this browser, on this device. On a shared computer, delete it from the list when you finish. After signing, you can also [lock the PDF with a password](/blog/how-to-password-protect-a-pdf) before you send it.

## Forms with boxes to fill in

If the document also has boxes for your name and address, [Fill & Sign PDF](/blog/how-to-fill-in-and-sign-a-pdf-form) does everything on one screen.
`,
    faqs: [
      ["Can I sign a PDF without printing it?", "Yes. You add the signature on screen and send the PDF back by email."],
      ["Is it free to sign a PDF?", "Yes, as many documents as you like, with no account."],
      ["Can I ask someone else to sign?", "The editor is for signing yourself. You can email the PDF to the other person, and they can open it in the editor and add their own signature."],
      ["Can I sign on my phone?", "Yes. Open the editor in your phone's browser, choose Sign and draw your signature with a finger."],
    ],
  }),

  guide({
    slug: "how-to-add-a-link-to-a-pdf",
    title: "How to add a link to a PDF",
    seoTitle: "How to Add a Clickable Link to a PDF",
    description: "Make words in a PDF open a web page when clicked. Select the words, paste the address and save. How to change or remove links too. Free, with pictures.",
    category,
    tags: ["add link to pdf", "hyperlink pdf", "clickable pdf", "edit pdf"],
    relatedTools: ["edit-pdf"],
    answer: "Open the PDF in BloomPDF's AI PDF editor, click a line and select the words. Press Add Link to Selection, paste the web address in place of the https:// that's there, and press Save. Download the PDF, and the words will open that page when someone clicks them.",
    steps: [
      ["Select the words", "Open your PDF and click the line. Drag over the words you want to link, or press Ctrl+A for the whole line. Then press Add Link to Selection on the right.", "link-select", "A selected name with the Add Link to Selection button ringed"],
      ["Paste the address", "The box already says https://. Press Ctrl+A (⌘A on a Mac) to select that, paste the full address over it, then press Save.", "link-address", "The New link URL box filled in with a web address"],
      ["Save and test", "Press Download, open the new file and click the link once to check it."],
    ],
    content: `
## Changing or removing a link

Press Scan for Links on the right. Every link on the page you're looking at is marked. Rest the mouse on one, and a small box shows its address. Press Edit to change it, then close the box with the × to keep the change. To take the link off, press Edit, then Remove.

## Make links easy to spot

A link you add works, but the words don't change colour by themselves. Make them blue or underlined in the same panel, so readers know they can click.

Use words that say where the link goes. "See the price list" is clearer than "click here", and it helps people who use screen readers.

## Email addresses and phone numbers

Clear the box first. For an email link, type mailto: and the address, such as mailto:hello@example.com. For a phone link, type tel: and the number.
`,
    faqs: [
      ["Do links work in every PDF reader?", "Web links work in the common ones, including browsers, Adobe Acrobat Reader and Apple Preview. Some apps ask before they open a page."],
      ["Can I remove a link but keep the words?", "Yes. Press Scan for Links, rest the mouse on the link, then choose Edit and Remove. The text stays."],
      ["Do links work on paper?", "No. If people will print the page, write out the address as well."],
    ],
  }),

  guide({
    slug: "how-to-redact-a-pdf",
    title: "How to redact a PDF properly",
    seoTitle: "How to Redact a PDF So Text Is Really Gone",
    description: "Black out names, account numbers and addresses in a PDF so they can't be copied back out. Why a black box isn't enough, and how to check. Free, with pictures.",
    category,
    tags: ["redact pdf", "black out text pdf", "remove sensitive information", "pdf privacy"],
    relatedTools: ["edit-pdf", "protect-pdf"],
    answer: "Open the PDF in BloomPDF's AI PDF editor, choose Redact and drag a box over each private detail. Press Remove marked content, then Remove for good. The words are taken out of the file, not just covered. Download it, then search the new file to check.",
    steps: [
      ["Mark what to remove", "Open your PDF and press Redact. Click a line, or drag a box over a word, number or picture. You can mark as many places as you like.", "redact-mark", "A phone number and an account number marked on a rental agreement"],
      ["Press Remove marked content", "The panel shows how many areas you marked. Click a mark if you want to take it off.", "redact-confirm", "The red Remove marked content button in the Redact panel"],
      ["Confirm", "Read the message, then press Remove for good. This can't be undone once you download the file, so keep your original.", "redact-dialog", "A window asking Remove what you marked, with the Remove for good button"],
      ["Check and save", "Black bars show where the details were. Press Download, then check the new file as described below.", "redact-done", "The agreement with black bars over the phone and account numbers"],
    ],
    content: `
## Why a black box isn't enough

If you draw a black rectangle over a name, the name is still in the file underneath. Anyone can select it, copy it and paste it somewhere else. This mistake has exposed private details in court papers and company reports.

Redaction removes the letters themselves. We tested this: after redacting an account number and downloading the file, the number was no longer in the text of the PDF or anywhere in the file's data.

## Check your work

1. Open the downloaded file.
2. Press Ctrl+F (⌘F on a Mac) and search for something you removed. There should be no matches.
3. Drag over a black bar, copy, and paste into a blank note. Nothing private should appear.

## The details people forget

- The same name in a header, a footer or a signature.
- Names in a picture or a scan. Drag a box over those too.
- The file name, such as "Osei medical letter.pdf".
- Hidden details like the author's name. See [how to remove hidden information from a PDF](/blog/how-to-remove-hidden-information-from-a-pdf).
`,
    faqs: [
      ["Can redacted text be recovered?", "Not from the file you download. The text under the marks is removed. Your original file still has it, so be careful which one you send."],
      ["Can I redact a scanned PDF?", "Yes. Drag a box over the area. The picture itself is changed there."],
      ["Is my document uploaded?", "No. The Redact tool works in your browser, which matters most for papers like these. Don't use Ask AI on them, because the AI has to be sent the text."],
      ["Should I still keep the original?", "Yes. Keep it somewhere private, because redaction is permanent in the new file."],
    ],
  }),

  guide({
    slug: "how-to-remove-hidden-information-from-a-pdf",
    title: "How to remove hidden information from a PDF",
    seoTitle: "How to Remove Metadata From a PDF",
    description: "PDFs can carry the author's name, dates, attachments and scripts you can't see on the page. How to find and remove them before sharing. Free, with pictures.",
    category,
    tags: ["remove pdf metadata", "pdf properties", "pdf privacy", "sanitize pdf"],
    relatedTools: ["edit-pdf", "protect-pdf"],
    answer: "Open the PDF in BloomPDF's AI PDF editor, choose Protect, then Clean. Press Strip metadata to remove details such as the author and program, or Sanitize document to remove scripts, attachments and comments as well. Press Download to save the clean copy.",
    steps: [
      ["Open Protect, then Clean", "Open your PDF and press Protect in the toolbar. The Inspect tab lists what the file contains. Go to the Clean tab to remove things.", "metadata-clean", "The Clean tab of the Protect panel with Strip metadata ringed"],
      ["Press Strip metadata", "This removes the title, author, program and dates stored in the file. Sanitize document goes further: it also takes out scripts, attached files, comments, highlights and pen drawings.", "metadata-done", "A message saying Metadata stripped"],
      ["Save the clean copy", "Press Download and send that copy. Your original still has the details."],
    ],
    content: `
## What a PDF can carry

- **Author and title.** Often filled in for you from your computer's user name or an old document.
- **The program and dates.** When the file was made, and with what.
- **Attachments.** Whole files can travel inside a PDF.
- **Scripts.** Small programs, used in some forms.

## See it for yourself

In Adobe Acrobat Reader, open File, then Properties. In Preview on a Mac, open Tools, then Show Inspector. In most browsers, look for Document properties in the PDF menu. Check your clean copy the same way.

## What this doesn't remove

Neither button touches names in the text or faces in photos. Use [Redact](/blog/how-to-redact-a-pdf) for those. Strip metadata also leaves comments and highlights in place.
`,
    faqs: [
      ["Does a PDF show who made it?", "Often, yes. Many programs save the computer user's name as the author. Look in the document's properties."],
      ["Will the PDF look different after cleaning?", "Not with Strip metadata. Sanitize document takes away comments, highlights and pen marks, and any scripts in a form stop working."],
      ["Does removing metadata make the file smaller?", "Only slightly. Use Compress PDF if size is the problem."],
    ],
  }),

  guide({
    slug: "how-to-insert-pages-into-a-pdf",
    title: "How to add pages to a PDF",
    seoTitle: "How to Add Pages to a PDF (Insert Anywhere)",
    updated: "2027-01-01",
    description: "Add a blank page or pages from another PDF exactly where you need them, then move, turn or delete pages. Free, in your browser, with step-by-step pictures.",
    category,
    tags: ["insert pages into pdf", "add page to pdf", "add blank page pdf", "edit pdf"],
    relatedTools: ["edit-pdf", "merge-pdf", "organize-pdf"],
    answer: "Open the PDF in BloomPDF's AI PDF editor. In the Pages panel on the left, press the plus sign and choose Blank page at the end or Merge PDF. To put pages in the middle, use the small buttons between two pages. Drag a page to move it, then press Download.",
    steps: [
      ["Add pages", "Open your PDF. Press the plus sign at the top of the Pages panel. Choose Blank page at the end, or Merge PDF to add every page of another file.", "insert-pages-add", "The plus menu in the Pages panel with Merge PDF ringed"],
      ["Or add them in the middle", "Move the mouse between two pages. Two small buttons appear: one adds a blank page there, the other inserts a PDF there."],
      ["See all pages at once", "Press the grid button to show the pages large. Drag a page to move it. The buttons on each page turn it or delete it.", "insert-pages-grid", "All three pages shown side by side in the page grid"],
      ["Save", "Press Download. The new PDF has the pages in the order you see."],
    ],
    content: `
## Which tool should I use?

- **One or two pages while you're editing:** the Pages panel in the editor.
- **Joining several whole files:** [Merge PDF](/blog/how-to-merge-pdf-files-without-uploading) is quicker.
- **Sorting a long document:** [Organize PDF](/blog/how-to-rearrange-pdf-pages) shows larger pages and moves many at once.

## Save one page on its own

The three dots at the top of the Pages panel can save the page you're on as a separate PDF, or save every page as its own file.

![The Pages menu with Save this page as a PDF, Save every page as its own PDF and Delete page 1](insert-pages-options)

## Pages of different sizes

A PDF can hold pages of different sizes, so a Letter page and an A4 page can sit together. On screen that's fine. If you're printing, choose "Fit" in the print window so nothing is cut off.
`,
    faqs: [
      ["Can I add a photo as a new page?", "Add a blank page, then use Add image to put the photo on it. For several photos, make a PDF with JPG to PDF and insert that."],
      ["Can I insert a PDF that has a password?", "Unlock it first with its password, then insert the unlocked copy."],
      ["Can I undo it?", "No. Undo covers text and drawings, not pages. The editor asks before it deletes a page. If you delete one by mistake, insert it again from your original file. If you add one by mistake, delete it."],
    ],
  }),

  guide({
    slug: "how-to-edit-a-scanned-pdf",
    title: "How to edit a scanned PDF",
    seoTitle: "How to Edit a Scanned PDF for Free",
    description: "A scan is a picture, so clicking the words does nothing. Turn it into real text, then change it. What works well, what doesn't, and what to do instead.",
    category,
    tags: ["edit scanned pdf", "ocr pdf editor", "scanned document", "edit pdf"],
    relatedTools: ["edit-pdf", "ocr-pdf", "scan-to-pdf", "pdf-to-word"],
    answer: "Open the scan in BloomPDF's AI PDF editor and press Recognize Text (OCR). After a few seconds the words become real text that you can click and change. It works best on clear, straight, printed pages. Check numbers and names, because recognition makes mistakes.",
    steps: [
      ["Press Recognize Text", "Open your scan. In the panel on the right, press Recognize Text (OCR). The first time, your browser downloads the reading software, so you need to be online. It reads one page at a time.", "edit-scanned-ocr", "A scanned page of notes with the Recognize Text button ringed"],
      ["Wait for it to finish", "The page looks the same afterwards, but the words are now real text.", "edit-scanned-read", "The scanned page after its text has been read"],
      ["Click a line", "Click the line you want to change.", "edit-scanned-edit", "One line of the scanned page open for editing"],
      ["Type and compare", "Type your change and press Enter. The new line is written in a standard font, so compare it with the lines around it.", "edit-scanned-done", "The scanned page with the edited line, which is slightly wider than the original"],
    ],
    content: `
## What to expect

Look at the last picture. The new line is readable, but it is slightly wider and lighter than the scanned lines around it. That's normal. The scan is a photo of printed letters, and the new words are typed on top. You can adjust the size and colour on the right to get closer.

## When it works well

- Printed text, scanned straight, at 300 dots per inch.
- Dark letters on plain, light paper.
- Changing a word, a date or a short line.

## When to do something else

- **Handwriting:** recognition is poor. [Type the words](/blog/how-to-add-text-to-a-pdf) in a clear space beside it.
- **A crooked phone photo:** straighten it first with [Scan to PDF](/blog/how-to-scan-documents-to-pdf).
- **Rewriting the whole page:** [make the scan searchable](/blog/how-to-make-a-scanned-pdf-searchable), copy the text into a document and lay it out again.
- **Another language:** the editor reads English and Hindi. [OCR PDF](/blog/how-to-make-a-scanned-pdf-searchable) reads ten languages, such as French, German, Spanish and Arabic.

## Check these by eye

Recognition often mixes up 0 and O, 1 and l, 5 and S. Check every amount, date, phone number and name against the original.
`,
    faqs: [
      ["How do I know if my PDF is a scan?", "Try to select a sentence with the mouse. If you can't, or the whole page turns blue, it's a scan."],
      ["What does OCR mean?", "Optical character recognition. The computer looks at a picture of text and works out the letters."],
      ["Is my scan sent anywhere to be read?", "No. The reading software runs in your browser. It is downloaded to your device, and your pages stay there."],
    ],
  }),

  guide({
    slug: "how-to-edit-a-pdf-on-your-phone",
    title: "How to edit a PDF on your phone",
    seoTitle: "Edit a PDF on iPhone or Android, No App",
    description: "Change text, sign, highlight and draw on a PDF in your phone's browser, without installing an app. Works on iPhone and Android. Free, with pictures.",
    category,
    tags: ["edit pdf on phone", "edit pdf iphone", "edit pdf android", "mobile pdf editor"],
    relatedTools: ["edit-pdf", "pdf-forms", "scan-to-pdf"],
    answer: "Open editor.bloompdf.app in your phone's browser, choose your PDF and tap the words to change them. The tools are along the bottom: swipe sideways to see them all. Tap the download button at the top to save the new PDF to your phone.",
    steps: [
      ["Open your PDF", "In Safari or Chrome, go to editor.bloompdf.app and choose your file. The page fits the screen, and the tools are along the bottom. Swipe them sideways for more.", "edit-on-phone-open", "A rental agreement open in the editor on a phone, with tools along the bottom"],
      ["Tap a line and type", "Tap the words. The keyboard opens, and a small bar offers bold, italic, underline, size and colour.", "edit-on-phone-type", "A heading being edited on a phone, with the format bar ringed"],
      ["Use the other tools", "Tap a tool such as Draw or Sign. Its settings slide up from the bottom. Close them with the cross, then use your finger on the page.", "edit-on-phone-options", "The Draw settings open at the bottom of the phone screen"],
      ["Save it", "Tap the download button at the top. The file usually goes to the Files app on an iPhone, and to Downloads on Android."],
    ],
    content: `
## Opening a PDF from an email

Save it to your phone first. On an iPhone, open the attachment, tap Share, then Save to Files. On Android, tap the download arrow on the attachment. Then choose it in the editor.

## Tips for a small screen

- Pinch, or use the plus button, to make the page bigger before you tap a small line.
- Use the arrows beside the page number to change pages.

## What's easier on a computer

Placing things exactly, long edits and sorting many pages. Your phone is best for signing, quick fixes and marking up. If you only need to fill in a form, [Fill & Sign PDF](/blog/how-to-fill-in-and-sign-a-pdf-form) works on a phone too.
`,
    faqs: [
      ["Do I need to install an app?", "No. It works in the browser you already have."],
      ["Does it work on an iPad or Android tablet?", "Yes. On a larger screen there is more room for the tools and the page."],
      ["Will it use my mobile data?", "Loading the page does. Your PDF isn't uploaded, so a big file doesn't cost extra data."],
      ["Where did my file go?", "On an iPhone, look in Files, then Downloads. On Android, open the Files or Downloads app."],
    ],
  }),

  guide({
    slug: "how-to-save-an-edited-pdf",
    title: "How to save an edited PDF, make it smaller or save it as Word",
    seoTitle: "Save an Edited PDF as PDF, Word or Smaller File",
    description: "All the ways to save your work from the AI PDF editor: a normal PDF, a smaller one for email, Word, Excel, PowerPoint, pictures, Markdown and more.",
    category,
    tags: ["save edited pdf", "download pdf", "export pdf", "pdf to word"],
    relatedTools: ["edit-pdf", "compress-pdf", "pdf-to-word"],
    answer: "Press Download in BloomPDF's AI PDF editor to save your changes as a PDF at full quality. Press the small arrow beside it for other choices: Smaller PDF for email, a Word document you can edit, or More formats for Excel, PowerPoint, pictures and text.",
    steps: [
      ["Open the download menu", "Press the arrow beside Download. PDF keeps full quality, the same as the main button. Word document gives you a .docx with the same layout.", "save-as-menu", "The download menu with Word document ringed"],
      ["Choose a smaller PDF", "Smaller PDF has three levels. A little smaller keeps pictures sharp for printing. Much smaller suits email. As small as possible lowers picture detail.", "save-as-smaller", "The three levels of Smaller PDF in the menu"],
      ["Or pick another format", "More formats, then Document convert, lists Excel, PowerPoint, OpenDocument, Rich Text, HTML, Markdown, EPUB and others. Images & text has PNG, JPG and plain text.", "save-as-formats", "The Export document window showing Word, Excel, PowerPoint, HTML, Markdown and EPUB"],
    ],
    content: `
## Which one do I need?

| You want to… | Choose |
| --- | --- |
| Send the finished document | Download |
| Email a file that's too big | Smaller PDF |
| Let someone keep writing in it | Word document |
| Work with the numbers | More formats, Excel |
| Put a page in a slide or on a website | More formats, PNG or JPG |
| Read it on an e-reader | More formats, EPUB |

## Keep the original

Download always makes a new file. If your browser gives it the same name with (1) at the end, that is the edited copy. Rename it, for example "Agreement signed.pdf", so nobody sends the wrong one.

## Converted files need a look

A PDF doesn't record paragraphs or tables, so converted Word and Excel files are rebuilt from what's on the page. Simple pages come out well. Check tables, columns and unusual fonts before you rely on them.
`,
    faqs: [
      ["Does the editor add a watermark?", "No. The downloaded file has only what you put in it."],
      ["Where is my file saved?", "In your browser's download folder, usually called Downloads."],
      ["Are my changes saved if I close the tab?", "Don't count on it. If you reopen the closed tab the file often comes back, but opening another PDF replaces it. Download a copy before you close."],
    ],
  }),
];
