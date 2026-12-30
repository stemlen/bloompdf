import type { HowToStep } from "./seoData";

type Steps = [string, string][];

/** The three "How it works" steps on each tool page, in plain words. */
const STEPS: Record<string, Steps> = {
  "merge-pdf": [["Choose your PDFs", "Pick two or more files, or drag them all in together."], ["Put them in order", "Drag a file to move it, or use the arrows under it."], ["Save one PDF", "Everything is joined in the order you see."]],
  "split-pdf": [["Choose a PDF", "You'll see a small picture of every page."], ["Say where to cut", "Type page ranges such as 1-5, 8-10, or cut every few pages."], ["Save the pieces", "Each piece is a PDF of its own."]],
  "remove-pages": [["Choose a PDF", "You'll see a small picture of every page."], ["Click the pages to take out", "Click a page again if you change your mind."], ["Save the rest", "You get a new PDF. Your original isn't touched."]],
  "extract-pages": [["Choose a PDF", "You'll see a small picture of every page."], ["Pick the pages to copy", "Click them, or type their numbers."], ["Save them as a new PDF", "Your original isn't touched."]],
  "organize-pdf": [["Choose a PDF", "You'll see a small picture of every page."], ["Move things around", "Drag pages into order, turn them, delete them or add a blank one."], ["Save the new PDF", "Pages are saved in the order you see."]],
  "scan-to-pdf": [["Choose photos of your paper", "Take them with your phone, or pick ones you already have."], ["Check the edges", "We find the edges of the paper. Drag a corner if one is off."], ["Save as PDF", "Each photo becomes a straight, flat page."]],
  "compress-pdf": [["Choose a PDF", "Files with lots of pictures shrink the most."], ["Choose how small", "You see about how big each level will be. Or type a limit, such as 500 KB."], ["Check and save", "You see the size before and after, then download it."]],
  "repair-pdf": [["Choose the damaged PDF", "We check it and tell you what we find."], ["Start with the quick repair", "It rebuilds the file and keeps the text."], ["Save the repaired PDF", "If it still won't open, try the thorough repair."]],
  "ocr-pdf": [["Choose a scanned PDF", "One where you can't select or search the words."], ["Pick the language", "Choose the language the pages are written in."], ["Save the result", "Get a PDF you can search, or just the text."]],
  "jpg-to-pdf": [["Choose your pictures", "JPG, PNG and other common kinds all work."], ["Put them in order", "Drag them around, then choose how they sit on the page."], ["Save one PDF", "Each picture gets a page."]],
  "word-to-pdf": [["Choose a Word file", "It needs to end in .docx."], ["Check the pages", "You see each page as it will look."], ["Save the PDF", "The words can still be searched and copied."]],
  "powerpoint-to-pdf": [["Choose a presentation", "It needs to end in .pptx."], ["Check the slides", "Each slide becomes a page. Animations aren't kept."], ["Save the PDF", "It opens on any device, without PowerPoint."]],
  "excel-to-pdf": [["Choose a spreadsheet", "It needs to end in .xlsx."], ["Check the pages", "You see how each sheet fits on paper."], ["Save the PDF", "Ready to print or send."]],
  "html-to-pdf": [["Choose a saved web page", "Or paste the HTML code."], ["Set up the page", "Choose the paper size, direction and margins."], ["Save the PDF", "Pictures that live on other websites may be missing."]],
  "markdown-to-pdf": [["Write or open your notes", "Type them here, or open a .md file."], ["Pick a style", "The preview changes as you type."], ["Save the PDF", "Headings, lists, tables and code are all kept."]],
  "text-to-pdf": [["Type or paste your text", "Or open a .txt file."], ["Choose how it looks", "Set the font, size, spacing and paper."], ["Save the PDF", "Long text runs on to as many pages as it needs."]],
  "pdf-to-jpg": [["Choose a PDF", "Every page becomes a picture."], ["Pick the kind and quality", "JPG is smaller. PNG is sharper."], ["Save the pictures", "Several pages arrive together in one ZIP file."]],
  "pdf-to-word": [["Choose a PDF", "It works best when you can select the words in it."], ["Let it convert", "Tables, pictures, fonts and colours are kept."], ["Save the Word file", "Open it in Word, Pages or Google Docs and edit it."]],
  "pdf-to-powerpoint": [["Choose a PDF", "Each page becomes a slide."], ["Let it convert", "Slides are pictures of your pages, so they look the same."], ["Save the presentation", "The page's text is put in the slide notes."]],
  "pdf-to-excel": [["Choose a PDF with tables", "It works best when you can select the numbers in it."], ["Let it convert", "Each table gets its own sheet, with one entry per cell."], ["Save the spreadsheet", "Check the columns before you rely on the figures."]],
  "pdf-to-pdfa": [["Choose a PDF", "PDF/A is the kind that archives and courts often ask for."], ["Let it convert", "We add what the format needs."], ["Save the file", "If someone requires strict PDF/A, check it with their validator."]],
  "edit-pdf": [["Open your PDF", "It opens in the AI PDF editor."], ["Make your changes", "Edit words, add pictures, draw, or tell the AI what to change."], ["Save the PDF", "Download it when you're done."]],
  "rotate-pdf": [["Choose a PDF", "You'll see a small picture of every page."], ["Turn the pages", "Turn all of them, or only the ones you click."], ["Save the PDF", "Pages stay turned in every app."]],
  "add-page-numbers": [["Choose a PDF", "You'll see a preview of the page."], ["Place the number", "Choose where it goes, how it looks and where to start."], ["Save the PDF", "The numbers are printed on every page you chose."]],
  "add-watermark": [["Choose a PDF", "You'll see a preview of the page."], ["Add your words or logo", "Set the size, angle and how see-through it is."], ["Save the PDF", "The mark is added to every page you chose."]],
  "crop-pdf": [["Choose a PDF", "You'll see the page with a frame around it."], ["Drag the frame", "Keep only the part you want, on one page or all."], ["Save the PDF", "Everything outside the frame is trimmed from view."]],
  "pdf-forms": [["Choose a form", "The boxes you can fill in are highlighted."], ["Fill it in and sign", "Type your answers, then draw or type your signature."], ["Save the PDF", "It's ready to email or print."]],
  "protect-pdf": [["Choose a PDF", "Anything you don't want others to open."], ["Choose a password", "Write it down somewhere safe. We can't recover it for you."], ["Save the locked PDF", "It asks for the password every time it's opened."]],
  "unlock-pdf": [["Choose a locked PDF", "Only unlock files you have the right to use."], ["Type its password", "Files that only block editing don't need one."], ["Save the unlocked PDF", "It opens without asking again."]],
};

export function getSteps(slug: string): HowToStep[] {
  return (STEPS[slug] ?? []).map(([name, text]) => ({ name, text }));
}
