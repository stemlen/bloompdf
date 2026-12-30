import { guide, type BlogPost } from "./types";

const category = "Use AI on a PDF";
const date = "2026-12-25";

/**
 * Guides for Ask AI in the editor. The pictures show real answers. The resume request
 * and some of the 30 ideas have not been tried, so the guides make no claim about them.
 */
export const aiGuides: BlogPost[] = [
  guide({
    slug: "how-to-edit-a-pdf-with-ai",
    title: "How to edit a PDF with AI",
    seoTitle: "How to Edit a PDF With AI (Free, With Pictures)",
    description: "Tell the AI what to change and it edits the PDF for you: rewrite text, translate, fill in forms, add page numbers. Free to try, with a picture of each step.",
    category,
    date,
    tags: ["ai pdf editor", "edit pdf with ai", "free ai pdf editor", "ask ai pdf"],
    relatedTools: ["edit-pdf", "pdf-forms", "ocr-pdf"],
    answer: "Open your PDF in BloomPDF's AI PDF editor and press Ask AI. Agree once, then type what you want, such as \"Rewrite section 2 in plain words\". The AI changes the page itself, and one Undo takes the change back. Then press Download.",
    steps: [
      ["Open Ask AI", "Open your PDF at editor.bloompdf.app and press Ask AI, the first button in the toolbar. Read the note about what is sent, then press Agree and turn on AI. You only do this once.", "ai-start", "The Ask AI panel beside a rental agreement, with the Agree and turn on AI button ringed"],
      ["Say what to change", "Type it as you would say it to a person. Name the place: a page, a heading or the words themselves.", "ai-ask", "The request to rewrite section 2 in plain, friendly words typed in the box"],
      ["Check, then download", "The page changes, and the panel says what was done. Read it. Press Undo these changes if it isn't right, or Download if it is.", "ai-rewrite", "Section 2 of the agreement rewritten on the page, and the Undo these changes button in the panel"],
    ],
    content: `
## What you can ask for

- **Words:** rewrite, shorten, [translate](/blog/how-to-translate-a-pdf), [fix spelling](/blog/how-to-fix-spelling-mistakes-in-a-pdf), or change a name everywhere.
- **Look:** make a heading bold, bigger or another colour.
- **Marks:** highlight, underline, circle something, or [write a note by hand](/blog/how-to-write-on-a-pdf-by-hand).
- **Forms:** [fill one in](/blog/how-to-fill-in-a-pdf-form-with-ai), or turn a printed form into one people can type in.
- **Pages:** delete, turn, move or add pages, and add page numbers.
- **Private details:** [mark them for removal](/blog/how-to-redact-a-pdf-with-ai).
- **Questions:** [ask what the PDF says](/blog/how-to-ask-questions-about-a-pdf) or [get a summary](/blog/how-to-summarize-a-pdf-with-ai).

## What it can't do

It can't sign for you, set a password, add a new picture or save the file in another format. The editor has buttons for those: [Sign](/blog/how-to-sign-a-pdf), Protect, [Add image](/blog/how-to-add-an-image-to-a-pdf) and the arrow beside [Download](/blog/how-to-save-an-edited-pdf).

## When clicking is quicker

For one typo or one date, [click the line and type](/blog/how-to-edit-text-in-a-pdf). It takes five seconds, and nothing is sent anywhere. Use the AI when there's a lot to change, or when you don't know where a button is.

## What is sent, and what it costs

Your question and the text of the pages it reads go to an AI company. The rest of the editor works on your own device. Read [is it safe to use AI on a PDF](/blog/is-it-safe-to-use-ai-on-a-pdf) before you use it on anything private.

There is a free amount each day. The panel shows how much is left. In our tests, summing up three pages and asking a question used less than 1% of it. Translating a full page used about 3%.
`,
    faqs: [
      ["Is there a free AI PDF editor?", "Yes. BloomPDF is free, with no account and no watermark. Its AI has a free amount each day. After that you can wait until tomorrow or use your own AI key."],
      ["Can AI really change the text in a PDF?", "Yes. In BloomPDF it changes the words on the page and keeps the font, size and place. Some other AI tools only answer questions about the PDF."],
      ["Can I undo what the AI did?", "Yes, one Undo takes back the whole request. Changes to whole pages, such as deleting one, can't be undone, so the editor asks you first."],
      ["Does it work on a scanned PDF?", "Not until the scan has been read. Press Recognize Text (OCR) in the editor first, then ask the AI."],
      ["Why did it say it couldn't reach the AI?", "The connection failed or the answer was cut off. It happened to us with long answers. Send the request again, or ask about a smaller part of the page."],
    ],
  }),

  guide({
    slug: "how-to-summarize-a-pdf-with-ai",
    title: "How to summarize a PDF with AI",
    seoTitle: "How to Summarize a PDF With AI for Free",
    description: "Get the main points of a long PDF in seconds, with page numbers you can click to check. Free, no account. Includes what to ask for and what to look out for.",
    category,
    date,
    tags: ["summarize pdf", "ai pdf summarizer", "pdf summary", "ask ai pdf"],
    relatedTools: ["edit-pdf", "ocr-pdf"],
    answer: "Open the PDF in BloomPDF's AI PDF editor, press Ask AI and choose Summarise this PDF. You get the main points in a few seconds. Page numbers in the answer are links, so you can check each point on its page.",
    steps: [
      ["Open the PDF and press Ask AI", "Go to editor.bloompdf.app and choose your PDF. Press Ask AI and agree to the note about what is sent. Then press Summarise this PDF, or type your own request.", "ai-ideas", "The Ask AI panel with the suggestion Summarise this PDF ringed"],
      ["Say how short it should be", "\"Summarise this PDF in three short points\" gives a tidier answer than \"summarise\". You can also say who it's for, such as \"for someone who hasn't read it\".", "ai-summary", "A three-point summary of a trail report in the panel beside the page"],
      ["Check the points that matter", "Click a page number in the answer to jump there. Read the original before you quote a number, a date or a promise."],
    ],
    content: `
## Better requests, better summaries

| You want | Ask |
| --- | --- |
| The gist | Summarise this PDF in three short points |
| Decisions | List every decision in this PDF and its page |
| Dates | List all dates and what happens on each |
| Money | What does this cost me, and when? |
| Something to send on | Write a two-sentence summary I can put in an email |

## Long PDFs

The AI reads up to 20 pages at a time and carries on until it has what it needs. For a very long report, ask about one part: "Summarise pages 12 to 20". That is quicker, and it's easier to check.

## Where summaries go wrong

A summary leaves things out. That's its job, but it may leave out the thing you needed. It can also join two facts that don't belong together. When we asked how long a walk was, the AI gave us the time from the train station instead, because that was the only time in the file.

Don't sign, pay or refuse something because of a summary. Read that page yourself.
`,
    faqs: [
      ["Can AI summarize a PDF for free?", "Yes. BloomPDF has a free amount of AI use each day, with no account. A three-page summary used less than 1% of it in our test."],
      ["Can it summarize a scanned PDF?", "Yes, after the scan has been turned into text. Press Recognize Text (OCR) in the editor, or use the OCR PDF tool first."],
      ["Can I get the summary in another language?", "Yes. Ask for it: \"Summarise this in Hindi\". The PDF itself doesn't change."],
      ["Is my PDF uploaded?", "The file isn't, but the text of the pages the AI reads is sent to an AI service. Don't use it for private papers unless you're happy with that."],
    ],
  }),

  guide({
    slug: "how-to-ask-questions-about-a-pdf",
    title: "How to ask questions about a PDF",
    seoTitle: "Chat With a PDF: Ask Questions, Get Page Numbers",
    description: "Ask a PDF a question in plain words and get an answer with the page it came from. Good for contracts, manuals and long reports. Free, no account needed.",
    category,
    date,
    tags: ["chat with pdf", "ask pdf", "ai pdf reader", "ask ai pdf"],
    relatedTools: ["edit-pdf", "ocr-pdf"],
    answer: "Open the PDF in BloomPDF's AI PDF editor, press Ask AI and type your question. The answer names the page it came from. Click the page number to go there and check it.",
    steps: [
      ["Open the PDF and press Ask AI", "Go to editor.bloompdf.app, choose your PDF and press Ask AI. The first time, read the note and agree to it.", "ai-start", "The Ask AI panel beside a rental agreement"],
      ["Ask one thing at a time", "Use everyday words. \"What do I have to pay, and when?\" works well.", "ai-question", "The answer lists the rent, the late fee and the deposit, with the link to page 1 ringed"],
      ["Click the page number", "It takes you to that page. Compare the answer with the real words. Then ask your next question. The AI remembers what you were talking about."],
    ],
    content: `
## Questions that get useful answers

- **A contract:** How do I end this, and how much notice do I give?
- **A manual:** How do I clean the filter?
- **A report:** What changed since last year, and on which page does it say so?
- **A letter from an office:** What do they want me to do, and by when?
- **Anything:** Is there something here I should worry about? Show me the page.

## How to catch a wrong answer

The AI sometimes answers a slightly different question. We asked a report "How long is the walk, and where does it start?" The report never says how long the trail is. The AI gave us the 20-minute walk from the train station.

Two habits protect you:

1. Click the page number every time it matters.
2. Add "If it isn't in the PDF, say so" to your question.

## Then change it, if you like

The same box edits the PDF. After "What is the late fee?" you can say "[Circle it in red](/blog/how-to-write-on-a-pdf-by-hand)" or "Rewrite that part in plain words". Most chat-with-PDF sites stop at answers.

For law, medicine or money, use the answer to find the right page, and then ask a person who knows the subject.
`,
    faqs: [
      ["Can I chat with a PDF for free?", "Yes. BloomPDF gives you a free amount of AI use each day, without an account."],
      ["Does the AI look things up on the internet?", "No. It works with your PDF and what the model already knows. If you only want what's in the PDF, say so in your question."],
      ["How long can the PDF be?", "The AI reads up to 20 pages at a time and can go on to the next ones. For long files, name the pages or the topic."],
      ["Can it read tables and pictures?", "It reads the text in tables. The free AI can't see pictures. A model with your own key may be able to."],
    ],
  }),

  guide({
    slug: "how-to-translate-a-pdf",
    title: "How to translate a PDF and keep the layout",
    seoTitle: "How to Translate a PDF and Keep the Layout",
    description: "Translate a PDF page into Hindi or another language right on the page, with headings and spacing kept. Free AI, with a real example and what to check.",
    category,
    date,
    tags: ["translate pdf", "pdf translator", "translate pdf to hindi", "ask ai pdf"],
    relatedTools: ["edit-pdf", "pdf-to-word", "ocr-pdf"],
    answer: "Open the PDF in BloomPDF's AI PDF editor, press Ask AI and type \"Translate this page into Hindi\", or the language you need. The words change on the page, and the headings, order and spacing stay. Do one page at a time, check it, then download.",
    steps: [
      ["Ask for the language", "Open your PDF at editor.bloompdf.app and press Ask AI. Type \"Translate this page into Hindi\", or name another language.", "ai-translate-ask", "An English rental agreement with the request to translate it into Hindi typed in the box"],
      ["Wait for the page to change", "A full page takes a little while. Each heading and paragraph is replaced in its own place.", "ai-translate", "The same agreement in Hindi, with its headings and layout kept"],
      ["Check it, then download", "Compare names, dates and amounts with the original. If you can, ask someone who speaks the language to read it. Then press Download."],
    ],
    content: `
## Which languages work

The AI can write many languages, but the editor also has to draw the letters.

- **Hindi** works, with joined letters drawn properly. The picture above is a real result.
- **Languages in Latin letters**, such as Spanish, French or German, use the fonts the editor already has.
- **Arabic and Hebrew** aren't handled correctly yet, because they run from right to left.
- For other scripts, try one page first. The editor warns you if it has no letters for them.

## When the translation is longer

Some languages need more room than others. The AI sets a longer paragraph again in the same space. If a page gets tight, ask it to "make the translation of section 3 shorter", or lower the text size.

## Keep the original

Translate a copy. A translated contract isn't the contract. If two people sign, agree which language counts. For a visa, a court or a school, you usually need a certified translator, not an AI.

## Only want to understand it?

Then don't change the page. Ask "What does this letter say, in English?" and read the answer in the panel.
`,
    faqs: [
      ["Can I translate a PDF for free?", "Yes. A full page used about 3% of BloomPDF's free daily amount in our test, so you can translate a number of pages a day."],
      ["Can it translate a whole PDF at once?", "You can ask, but we suggest one page at a time. It's easier to check, and one Undo takes back only that page."],
      ["Can it translate a scanned PDF?", "Turn the scan into text first with Recognize Text (OCR) in the editor."],
      ["Will it translate names and numbers?", "It is told to leave numbers, dates and amounts as they are. Names may be written in the other script, as in our Hindi example. Check them."],
    ],
  }),

  guide({
    slug: "how-to-fix-spelling-mistakes-in-a-pdf",
    title: "How to fix spelling mistakes in a PDF",
    seoTitle: "How to Check and Fix Spelling in a PDF Free",
    description: "Find and fix spelling and grammar mistakes in a finished PDF without going back to Word. A real example with pictures, including what the AI missed. Free.",
    category,
    date,
    tags: ["pdf spell check", "fix typo in pdf", "pdf grammar check", "ask ai pdf"],
    relatedTools: ["edit-pdf", "pdf-to-word"],
    answer: "Open the PDF in BloomPDF's AI PDF editor, press Ask AI and choose Find and fix spelling mistakes on this page. The AI corrects the words on the page in the same font. Read the page once more, then press Download.",
    steps: [
      ["Press the spelling suggestion", "Open your PDF at editor.bloompdf.app and press Ask AI. Then press Find and fix spelling mistakes on this page.", "ai-spelling-before", "A notice with several spelling mistakes, and the suggestion to find and fix them ringed"],
      ["Read what changed", "The words are corrected in place, and the panel lists each one. On this page it fixed six words and missed two things: \"childrens races\" and the small letter in \"may\". So read the page yourself too.", "ai-spelling", "The same notice with six words corrected, and the list of changes in the panel"],
      ["Do the next page", "Go to the next page and ask again. Then press Download."],
    ],
    content: `
## Say what it must not touch

An AI can be too helpful. These words keep it in line:

- "Fix spelling only. Don't change the wording."
- "Use British spelling."
- "Leave names and product names alone."

If you want to decide yourself, ask "List the spelling mistakes on this page, but don't change anything". Then correct the ones you agree with.

## One mistake that appears many times

Use [find and replace](/blog/how-to-find-and-replace-in-a-pdf). It changes a word on every page at once, and nothing leaves your device.

## Check these by eye

- Names of people and places. The AI can't know how someone spells their name.
- Apostrophes and capital letters. The AI missed one of each in our example.
- Words that are spelled correctly but are wrong, such as "form" for "from".
- Numbers. No spelling check will tell you that 2026 should be 2027.
`,
    faqs: [
      ["Does Adobe Reader or a browser check spelling in a PDF?", "They can check what you type in forms and comments, but a finished PDF is meant for reading. To correct the page itself, you need an editor that changes existing text."],
      ["Will the font stay the same?", "Yes, as long as the PDF contains the letters that are needed. If one is missing, the editor uses a close font."],
      ["Can it fix grammar too?", "Yes. Ask \"Fix spelling and grammar on this page\"."],
      ["Can I undo one correction and keep the rest?", "Undo takes back the whole request. To change one word back, click that line and type."],
    ],
  }),

  guide({
    slug: "how-to-fill-in-a-pdf-form-with-ai",
    title: "How to fill in a PDF form with AI",
    seoTitle: "How to Fill In a PDF Form With AI for Free",
    description: "Tell the AI your answers in one sentence and it puts each one in the right box and ticks the right squares. A real form, step by step, with pictures.",
    category,
    date,
    tags: ["ai form filler", "fill pdf form", "auto fill pdf", "ask ai pdf"],
    relatedTools: ["pdf-forms", "edit-pdf"],
    answer: "Open the form in BloomPDF's AI PDF editor, press Ask AI and type your answers in one go, such as your name, the date and what to tick. The AI puts each answer in its box. Check every box, sign it yourself, then download.",
    steps: [
      ["Type your answers", "Open the form at editor.bloompdf.app and press Ask AI. Write your answers in any order, such as \"Tick the projector and parking boxes and set the date needed to 14 March 2027\".", "ai-fill-ask", "A room booking form with the answers typed in one message"],
      ["Check every box", "The AI fills in the boxes, picks from lists and ticks squares. It leaves the rest empty, so tell it more or type those boxes yourself.", "ai-fill", "The form with the date filled in and the projector and parking boxes ticked"],
      ["Sign and download", "The AI can't sign for you. Choose [Sign](/blog/how-to-sign-a-pdf) in the toolbar, place your signature and press Download."],
    ],
    content: `
## When this is worth it

For a form with four boxes, click and type. It's just as quick, and nothing is sent. The AI helps when a form is long, when its questions are hard to follow, or when it's in another language.

You can also ask first: "What does this form want from me?" or "What does box 7 mean?"

## Never type these into an AI

- Passwords and PINs
- Bank card numbers
- Passport or ID numbers

Fill in the harmless boxes with the AI, then click the private ones and type them yourself. That part stays on your device.

## Nothing to click in the form?

Then it's only a picture of a form, or it was made for printing. Ask the AI to "Make this a form people can fill in", or read [how to make a fillable PDF](/blog/how-to-make-a-fillable-pdf-form).
`,
    faqs: [
      ["Can AI fill in a PDF form automatically?", "Yes, with the facts you give it. It doesn't know your details, and it is told to ask for what is missing and not to make it up."],
      ["Does it remember my details for the next form?", "No. When you start a new conversation, type them again."],
      ["Can it tick boxes and choose from lists?", "Yes. It ticks boxes and picks one of the choices the form offers."],
      ["Can it sign the form?", "No. Signing is up to you. Use the Sign button in the editor."],
    ],
  }),

  guide({
    slug: "how-to-make-a-fillable-pdf-form",
    title: "How to make a fillable PDF form",
    seoTitle: "How to Make a Fillable PDF Form for Free",
    description: "Turn a printed form into a PDF people can type in. The editor finds the lines and boxes for you, and you can add your own fields. Free, with pictures.",
    category: "Edit a PDF",
    date,
    tags: ["fillable pdf", "make pdf fillable", "pdf form creator", "pdf form fields"],
    relatedTools: ["edit-pdf", "pdf-forms", "word-to-pdf"],
    answer: "Open your form in BloomPDF's AI PDF editor, choose Forms and press Find fields automatically. It turns the printed lines and boxes into fields people can type in and tick. Add any that are missing, try it under Fill in, then download it.",
    steps: [
      ["Choose Forms", "Open the form at editor.bloompdf.app and choose Forms in the toolbar. Press Find fields automatically.", "forms-find", "A printed sign-up form with the Find fields automatically button ringed"],
      ["Check the fields", "Each line and box that should be filled in now has a field. Click one to change its name, or to say that it must be filled in. To add one, choose its kind under Add a field and click the page.", "forms-found", "The same form with fields on every line and tick box, and a list of them in the panel"],
      ["Try it, then download", "Press Fill in and complete it as if you were the person getting it. Then press Set up fields again to correct anything, and download the PDF.", "forms-fill", "The Fill in view, where the form can be tried before it is sent"],
    ],
    content: `
## Start with a tidy page

No form yet? Make one in Word or Google Docs, with a line of underscores or an empty box after each question. [Turn it into a PDF](/blog/convert-word-to-pdf-preserve-formatting), then let the editor find the lines.

## Useful settings

- **Must be filled in** reminds people about an empty box.
- **Kind of answer** can be a date, a number or an amount of money.
- **Work it out** adds up other number fields, such as a total.
- **Help text** explains a field, and screen readers read it out.
- **Tab order** decides where the Tab key goes next.

## Let the AI do it

Press Ask AI and choose Make this a form people can fill in. It finds the same lines and boxes. The text of the page is sent to the AI service, which isn't so when you use the Forms tool.

![A sign-up form that the AI has turned into a form with fields](ai-make-form)

## Getting the answers back

People save the PDF and send it back to you. Open it in the editor to read it. Under Fill in, you can download what they wrote as a CSV file for Excel or Google Sheets. If you expect hundreds of replies, an online form is less work.
`,
    faqs: [
      ["Can I make a fillable PDF without Adobe Acrobat?", "Yes. The Forms tool in BloomPDF's AI PDF editor is free, and your file stays on your device."],
      ["Will the form work in other programs?", "It uses standard PDF form fields, which Adobe Reader, Apple Preview and web browsers can fill in. Try yours in the program your readers use."],
      ["Can I add a tick box or a list?", "Yes. Under Add a field you can choose text, tick boxes, a choice of answers, a list, a button and more."],
      ["Can I stop people changing the answers later?", "Yes. Under Fill in, press Make answers permanent. That turns the answers into ordinary text on the page."],
    ],
  }),

  guide({
    slug: "how-to-redact-a-pdf-with-ai",
    title: "How to redact names and numbers in a PDF with AI",
    seoTitle: "AI PDF Redaction: Find Names and Numbers Free",
    description: "Let AI find the names, phone numbers and account numbers in a PDF, check what it marked, then remove them for good. With pictures and an important warning.",
    category,
    date,
    tags: ["ai redaction", "redact pdf", "remove personal information pdf", "ask ai pdf"],
    relatedTools: ["edit-pdf", "protect-pdf"],
    answer: "Open the PDF in BloomPDF's AI PDF editor, press Ask AI and say what to find, such as \"Mark all names and phone numbers for removal\". The AI only marks them. You check the marks, then press Remove for good to take the words out of the file.",
    steps: [
      ["Say what to look for", "Press Ask AI and name each kind of detail: names, phone numbers, account numbers, addresses.", "ai-redact-marked", "The panel says which details were marked, with the Remove for good button ringed"],
      ["Check every page yourself", "Read the page and compare. Look for what the AI may have missed, such as a nickname or a number in a footer. Mark those with the Redact tool."],
      ["Remove for good", "Press Remove for good and confirm. The words are taken out of the file, not just covered. Then press Download.", "redact-done", "The agreement with the private details blacked out"],
    ],
    content: `
## Read this first

To find the private details, the AI has to read them. That means **the text of the page is sent to an AI company before anything is removed.** For medical records, court papers or a customer list, that may be exactly what you must not do.

For those, use the [Redact tool](/blog/how-to-redact-a-pdf) by hand. It does the same removal, and nothing leaves your device. If a detail appears many times, search for it with Ctrl+F (⌘F on a Mac) to find every place.

## Good uses for AI redaction

- Making an example from your own old invoice
- Taking names out of notes you were going to share anyway
- A quick second look after you've done it by hand, if the text isn't secret

## Before you send the file

1. Open the downloaded PDF in another program.
2. Search for one of the removed words. It shouldn't be found.
3. [Remove the hidden information](/blog/how-to-remove-hidden-information-from-a-pdf), because the author's name can sit there.
`,
    faqs: [
      ["Can AI redact a PDF automatically?", "It can find and mark the details. In BloomPDF you always press the last button yourself, because a missed name can't be called back."],
      ["Is AI redaction safe?", "The removal is real: the words are gone from the file. But the AI service reads the text first. For secret papers, redact by hand."],
      ["Does it find everything?", "No tool can promise that. Names inside pictures, odd spellings and handwriting are easy to miss. Read the page yourself."],
      ["Can I undo it?", "Until you remove for good, you can undo the marks. Keep the original file somewhere safe."],
    ],
  }),

  guide({
    slug: "how-to-remove-a-watermark-from-a-pdf",
    title: "How to remove a watermark from a PDF",
    seoTitle: "How to Remove a Watermark From a PDF Free",
    description: "Take an old DRAFT or CONFIDENTIAL stamp off your own PDF in one step and keep the text under it. Free, with pictures, and when a watermark won't come off.",
    category: "Edit a PDF",
    date,
    tags: ["remove watermark from pdf", "delete watermark pdf", "draft watermark", "ask ai pdf"],
    relatedTools: ["edit-pdf", "add-watermark"],
    answer: "Open the PDF in BloomPDF's AI PDF editor, press Ask AI and type \"Remove the watermark\". It takes the mark off every page and leaves the text alone. The Watermark tool can do it too, without AI. Only do this to documents that are yours.",
    steps: [
      ["Ask for it", "Open the PDF at editor.bloompdf.app, press Ask AI and type \"Remove the watermark\". For some pages only, say which: \"Remove the watermark from page 1\".", "ai-watermark-before", "A report with DRAFT across the page and the request to remove the watermark"],
      ["Check the pages", "The mark goes from all pages at once. The panel says which pages it was taken from.", "ai-watermark-gone", "The same report without the DRAFT mark"],
      ["Download", "Press Download to save the clean copy. If something looks wrong, press Undo these changes."],
    ],
    content: `
## Without AI

Choose Watermark in the toolbar. It lists the watermarks it finds, and you can remove them there. Nothing is sent anywhere. If you still have the Word file the PDF came from, it's better to take the watermark off there and [make the PDF again](/blog/convert-word-to-pdf-preserve-formatting).

## When it won't come off

- **It's part of a scan.** Then the mark and the page are one picture. No editor can lift it off cleanly.
- **It was flattened into the page.** Some programs mix the mark with the text. If taking it out would harm the text, the editor leaves it and tells you.
- **It comes from a trial program.** Buy that program, or make the PDF again with [a free tool that adds no watermark](/).

## Is it allowed?

If the document is yours, yes. A DRAFT stamp on your own report is yours to remove. A photographer's name, a stock photo mark or a sample exam's stamp belongs to someone else. Taking it off can break copyright law. Ask the owner for a clean copy.
`,
    faqs: [
      ["Can I remove a watermark from a PDF for free?", "Yes, in BloomPDF's AI PDF editor, with the Watermark tool or by asking the AI. It adds no mark of its own."],
      ["Will the text under it be damaged?", "No. If the mark can't be taken out without harming the text, the editor leaves it there and says so."],
      ["How do I remove a watermark from one page only?", "Name the page: \"Remove the watermark from page 2\"."],
      ["How do I put a new one on?", "Use the Add watermark tool, or ask the AI for one."],
    ],
  }),

  guide({
    slug: "how-to-write-on-a-pdf-by-hand",
    title: "How to write on a PDF by hand",
    seoTitle: "How to Write on a PDF: Notes, Circles, Pen",
    description: "Circle a number, scribble a note or draw an arrow on a PDF, with your finger, a mouse or by asking the AI to write it for you. Free, with pictures.",
    category: "Edit a PDF",
    date,
    tags: ["write on pdf", "handwriting on pdf", "annotate pdf", "ask ai pdf"],
    relatedTools: ["edit-pdf", "pdf-forms"],
    answer: "Open the PDF in BloomPDF's AI PDF editor and choose Draw to write with your finger, a pen or a mouse. Is your mouse writing hard to read? Press Ask AI and say \"Write 'check this' next to the rent by hand\". Then press Download.",
    steps: [
      ["Use the pen yourself", "Choose Draw in the toolbar and pick the pen, a line, an arrow or a shape. Then drag on the page. On a phone or tablet, use your finger.", "draw-shapes", "The Draw panel with the arrow ringed"],
      ["Or ask the AI to write it", "Press Ask AI and say what to write and where: \"Circle the monthly rent in red and write 'check this' next to it by hand\".", "ai-handwriting", "The rent circled in red with the note check this in blue handwriting beside it"],
      ["Move it into place, then download", "Notes and circles can be dragged, made bigger, given another colour or deleted. Press Download when you're done."],
    ],
    content: `
## What the AI's pen can do

- Write in joined-up letters or in separate ones ("print it")
- Draw a tick, a cross, an arrow, a heart, a star, a smiley and a few more
- Put them beside words, on a picture or inside a circle

It writes in Latin letters only. For Hindi or another script, ask for typed text, or write it yourself with the pen.

Its handwriting is a general one. It isn't yours, so **don't use it as a signature**. The editor has a [Sign tool](/blog/how-to-sign-a-pdf) for that.

## Neater notes with a mouse

Zoom in first. Write large, then drag a corner of the note to make it smaller. Or use [Add text](/blog/how-to-add-text-to-a-pdf) for typed notes and keep the pen for circles and arrows.

## Marking work or checking a draft

Circles and arrows show where. Words say what. A circle with no note leaves people guessing. For long comments, number the circles and list the notes at the end of the page.
`,
    faqs: [
      ["Can I write on a PDF with my finger?", "Yes. Open the editor in your phone or tablet's browser, choose Draw and write on the page."],
      ["Can I turn typed text into handwriting?", "Yes. Ask the AI to write it by hand. It draws the words as pen strokes, in Latin letters."],
      ["Can I erase only my notes?", "Yes. Use Erase for pen marks, or click a note and delete it. The page underneath doesn't change."],
      ["Will other people see my notes?", "Yes, after you download the PDF and send it. The notes are saved in the page."],
    ],
  }),

  guide({
    slug: "how-to-edit-a-resume-pdf",
    title: "How to edit a resume in PDF",
    seoTitle: "How to Edit a Resume PDF Free (With AI Help)",
    description: "Update a job title, a date or your profile in a resume PDF without the original file. How to use AI for better wording and keep every fact true. Free.",
    category,
    date,
    tags: ["edit resume pdf", "ai resume editor", "update cv pdf", "ask ai pdf"],
    relatedTools: ["edit-pdf", "pdf-to-word", "compress-pdf"],
    answer: "Open your resume in BloomPDF's AI PDF editor. Click a line to change a date or a job title. For better wording, press Ask AI and say \"Rewrite my profile in two short sentences. Use only facts from this page\". Read it aloud, then download it.",
    steps: [
      ["Correct the facts first", "Open the PDF at editor.bloompdf.app. Click any line to change a phone number, a date or a job title, and press Enter."],
      ["Ask for better wording", "Press Ask AI and name one part. Always add \"Use only facts from this page\".", "ai-resume-before", "A resume with a long, vague profile and the request to rewrite it typed in the box"],
      ["Make sure it's still you", "Read the new text. Would you say it in an interview? If not, change it or press Undo these changes. Then press Download."],
    ],
    content: `
## Requests that help

- "Shorten each job to two lines. Keep the numbers."
- "Start each line under Experience with a verb."
- "Compare my resume with this job advert: … What is missing?" Then add what's true, yourself.
- "Find spelling mistakes, but don't change anything."

## What not to let it do

An AI likes to add "results-driven" and "proven track record". Recruiters read those words all day. Real numbers say more: 40 bookings a week, 25 events a year. If it adds something you didn't do, take it out. You will be asked about it.

## When to go back to Word

New jobs need new lines, and text in a PDF doesn't move down to make room. To add a whole job, [turn the PDF into Word](/blog/how-to-convert-pdf-to-word), change it there and [save it as a PDF again](/blog/convert-word-to-pdf-preserve-formatting).

## Before you send it

1. Name the file so people can find it: Amara-Osei-Resume.pdf.
2. Check your links and your phone number.
3. If the website has a size limit, [compress it](/blog/how-to-compress-a-pdf).

Your resume has your name, address and phone number in it. The AI service gets the text of the page. If you'd rather not send that, edit it by hand. It works just as well.
`,
    faqs: [
      ["Can I edit my resume PDF without Word?", "Yes. Click a line in BloomPDF's AI PDF editor and type. The font and layout stay the same."],
      ["Is it OK to use AI on a resume?", "For wording, most people see it like a spelling check. The facts must be yours. Some employers have rules about AI, so read the advert."],
      ["Will the new text match the old font?", "Usually. A PDF may not contain every letter of its font. Then the editor picks a close one, so look at the page before you send it."],
    ],
  }),

  guide({
    slug: "ai-prompts-for-pdf-editing",
    title: "30 things you can ask an AI PDF editor",
    seoTitle: "30 AI Prompts for Editing PDFs That Work",
    description: "Copy these requests to edit, translate, summarize, mark up and fill in a PDF with AI. Plus four habits that give you better results the first time.",
    category,
    date,
    tags: ["ai pdf prompts", "ai pdf editor", "edit pdf with ai", "ask ai pdf"],
    relatedTools: ["edit-pdf"],
    answer: "Good requests name the place, the change and the limit: \"On page 2, rewrite the last paragraph in one sentence. Keep the date.\" Open a PDF in BloomPDF's AI PDF editor, press Ask AI and copy any request below.",
    content: `
## Change the words

1. Rewrite section 2 in plain, friendly words.
2. Make the last paragraph half as long. Keep the date and the amount.
3. Change "tenant" to "renter" everywhere.
4. Translate this page into Hindi.
5. Find and fix spelling mistakes on this page. Don't change the wording.
6. Make this letter more polite, but keep it short.
7. Write the numbers in the text as words.

## Change the look

8. Make all the headings on this page bold.
9. Make the title red and 28 points.
10. Underline the deadline.

## Mark it up

11. Highlight every sentence about money.
12. Circle the monthly rent in red and write "check this" next to it by hand.
13. Draw an arrow to the total.
14. Put a tick next to each finished item.

![A rent amount circled in red with a handwritten note beside it](ai-handwriting)

## Forms

15. Fill in this form. Name: … Phone: … Date: …
16. What does this form want from me?
17. Make this a form people can fill in.

## Pages

18. Add page numbers at the bottom, like Page 1 of 3.
19. Delete page 3.
20. Turn page 2 the right way up.
21. Move the last page to the front.
22. Put a DRAFT watermark on every page.
23. Remove the watermark.

![The editor asks before the AI deletes a page, because that can't be undone](ai-delete-page)

## Ask about it

24. Summarise this PDF in three short points.
25. What do I have to pay, and when?
26. List every date and what happens on it.
27. What does this say about cancelling? Which page?
28. Explain page 4 as if I were 12 years old.
29. Is there anything here I should ask about before I sign?

## Take things out

30. Mark names, phone numbers and emails for removal.

## Four habits that help

- **Name the place.** "The second paragraph on page 3" beats "that bit".
- **Set a limit.** "In one sentence", "keep the numbers", "don't change anything else".
- **Ask for one thing at a time.** Then one Undo takes back one thing.
- **Say "if you're not sure, ask me".** A question is cheaper than a wrong change.

We tried about half of these on the made-up documents in our pictures, not all 30. An AI may answer the same words differently on your document, so check the page.

New to this? Start with [how to edit a PDF with AI](/blog/how-to-edit-a-pdf-with-ai). For private papers, read [is it safe to use AI on a PDF](/blog/is-it-safe-to-use-ai-on-a-pdf) first.
`,
    faqs: [
      ["Do I need special words for the AI?", "No. Write as you would to a helpful colleague. You can write in your own language too."],
      ["Why did it change something I didn't ask for?", "Requests like \"make it better\" leave too much open. Press Undo, then say exactly what to change and what to keep."],
      ["What can't the AI do?", "It can't sign, set a password, add a new picture or save as Word. Use the buttons in the editor for those."],
    ],
  }),

  guide({
    slug: "is-it-safe-to-use-ai-on-a-pdf",
    title: "Is it safe to use AI on a PDF?",
    seoTitle: "Is It Safe to Use AI on a PDF? What Gets Sent",
    description: "What an AI PDF editor sends, who gets it and how long it can be kept. Which documents to keep away from AI, and how to do the same job without it.",
    category,
    date,
    tags: ["ai pdf privacy", "is ai pdf safe", "ai pdf editor", "private pdf"],
    relatedTools: ["edit-pdf", "protect-pdf"],
    answer: "It's fine for documents you wouldn't mind a stranger reading, and a bad idea for secret ones. An AI has to read the text to help you, so the text leaves your device. In BloomPDF this happens only when you use Ask AI. Everything else in the editor stays on your device.",
    content: `
## What BloomPDF sends

![The note shown before the AI is turned on, which says what is sent and to whom](ai-start)

Nothing, until you press Ask AI, agree and send a request. Then these are sent:

- your question, and the earlier messages in that conversation
- the text of the pages the AI reads to answer it, which can be the whole document

They go through our server to **Sarvam AI**, a company in India. The PDF file itself isn't uploaded. The AI's answer comes back, and your own browser makes the change.

As the note in the editor says, Sarvam can keep what it gets and use it to improve its AI. So please don't use the free AI for private documents.

If you [use your own key](/blog/how-to-use-claude-chatgpt-or-gemini-to-edit-a-pdf), the text goes straight from your browser to the service you chose, and that service's rules apply.

## Keep these away from any AI

- Medical records and test results
- Bank statements, tax papers, and passport or ID scans
- Contracts and plans your employer calls confidential
- Lists of customers, patients or pupils
- Anything with someone else's secrets in it

## Do the same job without AI

| Instead of asking the AI to | Do this in the editor. Nothing is sent |
| --- | --- |
| Fix a typo | [Click the line and type](/blog/how-to-edit-text-in-a-pdf) |
| Change a name everywhere | [Find and replace](/blog/how-to-find-and-replace-in-a-pdf) |
| Fill in a form | [Click a box and type](/blog/how-to-fill-in-and-sign-a-pdf-form) |
| Mark private details | [Use the Redact tool](/blog/how-to-redact-a-pdf) |
| Delete or move pages | [Use the page list](/blog/how-to-insert-pages-into-a-pdf) |
| Remove a watermark | [Use the Watermark tool](/blog/how-to-remove-a-watermark-from-a-pdf) |

## Four questions to ask any AI PDF tool

1. Does the whole file go to a server, or only some text?
2. Which AI company gets it?
3. How long is it kept?
4. Is it used to train the AI?

If the answers are hard to find, treat that as your answer.

## The other risk: wrong answers

An AI can be wrong and sound sure. It gave us a wrong walking time in our own test. Check names, numbers and dates on the page before you act on them.
`,
    faqs: [
      ["Does BloomPDF upload my PDF?", "No. The file stays on your device. Only if you use Ask AI is the text of the pages it reads sent to an AI service, and the editor asks you first."],
      ["Can I use the editor and never turn the AI on?", "Yes. All the other tools work without it, and then nothing from your PDF is sent."],
      ["Is my own key safer than the free AI?", "It depends on the service. Many promise not to train on what you send with a key. Read the rules of the one you choose."],
      ["Can I use AI at work?", "Ask first. Many employers have a list of AI tools you may use, and of papers you may not put into them."],
    ],
  }),

  guide({
    slug: "how-to-use-claude-chatgpt-or-gemini-to-edit-a-pdf",
    title: "How to edit a PDF with Claude, ChatGPT or Gemini",
    seoTitle: "Edit a PDF With Claude, ChatGPT or Gemini",
    description: "Connect the AI you like best to a free PDF editor with your own key, so it changes the PDF itself. What a key is, what it costs and how to keep it safe.",
    category,
    date,
    tags: ["edit pdf with chatgpt", "claude pdf editor", "gemini pdf", "own api key"],
    relatedTools: ["edit-pdf"],
    answer: "Open a PDF in BloomPDF's AI PDF editor, press Ask AI and choose Use another AI with my own key. Pick Claude, OpenAI (the maker of ChatGPT), Google Gemini, OpenRouter or Sarvam AI, paste a key from that service and choose a model. It then edits the page for you.",
    steps: [
      ["Choose the service", "Press Ask AI, then Use another AI with my own key. If the AI is already on, press the key button at the top of the panel. Choose a service from the list.", "ai-own-key", "The form for using your own key, with the list of services ringed"],
      ["Get a key and paste it", "Press Get a key to open that service's own page. Sign in there, make a key and copy it. Paste it in the box and press Continue."],
      ["Choose a model", "You see the models your key can use. Choose one and press Save and use. Then [say what to change](/blog/how-to-edit-a-pdf-with-ai) as usual."],
    ],
    content: `
## What is a key?

A key is a long password that lets one program use your account with an AI service. It isn't the same as a ChatGPT, Claude or Gemini subscription. Those are for their own apps. A key is paid for by use, and usually needs its own payment details.

## Why use your own?

- You've used up the free amount for today.
- You want a certain model.
- You want that company's rules for your data, not those of the free AI.
- Some models can see pictures, so they can look at charts and at the layout.

## Keep the key safe

- It is saved in your browser and sent only to the service you chose. We never get it.
- Don't save it on a shared computer. Remove key takes it out again.
- Set a spending limit on the service's own page.
- If you think someone has seen it, delete it there and make a new one.

## Why not use the ChatGPT or Claude app?

You can give those apps a PDF and ask about it. That's fine for questions. But to change the PDF, they usually have to make a new file, and the fonts and layout can come out different. Here the AI uses the editor's own tools on your page, so what you don't ask about stays as it was.

## How well have we tested this?

We tested the free Sarvam AI ourselves for these guides. We have not yet tried every service with a real key. If one doesn't work for you, please [tell us](/contact).
`,
    faqs: [
      ["Can ChatGPT edit a PDF?", "With an OpenAI key in BloomPDF's AI PDF editor, a GPT model can change your PDF on the page. In the ChatGPT app, you usually get a new file."],
      ["What does it cost?", "BloomPDF is free. The AI service charges you for what you use. A short request is usually a tiny amount, but check that service's prices."],
      ["Can I use a model on my own computer?", "Yes, if it has an OpenAI-compatible address that allows use from a browser. Choose Another service and enter its address."],
    ],
  }),

  guide({
    slug: "what-is-an-ai-pdf-editor",
    title: "What is an AI PDF editor?",
    seoTitle: "What Is an AI PDF Editor? A Plain Explanation",
    description: "An AI PDF editor changes a PDF when you tell it what you want. How that differs from chatting with a PDF, when it helps and when a normal editor is better.",
    category,
    date,
    tags: ["ai pdf editor", "what is ai pdf editor", "chat with pdf", "pdf ai"],
    relatedTools: ["edit-pdf", "pdf-to-word"],
    answer: "An AI PDF editor is a program that changes a PDF when you say what you want in plain words, such as \"translate page 2\" or \"fill in my name\". A good one changes the page itself, keeps the layout and lets you undo it. Many tools called \"AI PDF\" only answer questions about the file.",
    content: `
## Three kinds of tool share the name

1. **It answers.** You ask, it tells you what the PDF says. The file doesn't change. Most "chat with PDF" sites are this kind.
2. **It writes a new file.** It takes the words, changes them and gives you a new document. The layout may look different.
3. **It edits.** It changes the lines you name on the page you have, and leaves the rest alone.

BloomPDF is the third kind, and also answers questions. Before you pay for any tool, ask which kind it is.

![The AI has rewritten one section of an agreement, and the rest of the page is unchanged](ai-rewrite)

## How it works

The AI never touches the file. It reads the text of the page and decides on a step, such as "replace lines 14 and 15 with this". The editor then does that step, with the same tools you would click. That is why the fonts stay, and why Undo works.

## Where AI helps

- Many small changes at once
- Another language
- Long documents you need to understand quickly
- Forms with confusing questions
- When you know what you want, but not which button does it

## Where it doesn't

- One typo. [Click and type](/blog/how-to-edit-text-in-a-pdf).
- Papers you must keep secret. See [is it safe](/blog/is-it-safe-to-use-ai-on-a-pdf).
- Exact design work, such as moving a logo by a millimetre
- Anything where a small mistake is expensive and nobody will check it

## What to look for

- Does it change the text that's already there?
- Can you see what it did, and undo it?
- Does it ask before it deletes something?
- Does it say who gets your text?
- Can you use the rest of the editor without the AI?

Compare the main ones in [the best AI PDF editors of 2027](/blog/best-ai-pdf-editors-2027), or [try it on your own PDF](/blog/how-to-edit-a-pdf-with-ai).
`,
    faqs: [
      ["Is an AI PDF editor better than a normal one?", "For big or wordy jobs, yes. For small exact ones, a normal editor is quicker. BloomPDF has both in one place."],
      ["Are AI PDF editors free?", "Some have a free amount and then charge. BloomPDF has a free amount each day and no paid plan. After that you can use your own AI key."],
      ["Do I need to know how to write prompts?", "No. Say what you want and where. Our list of 30 requests can give you ideas."],
      ["Does AI PDF editing work on a phone?", "Yes. Open the editor in your phone's browser and press Ask AI."],
    ],
  }),
];
