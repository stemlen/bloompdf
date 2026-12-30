import { toolMeta } from "./toolMeta";
import { getSteps } from "./toolSteps";

export interface FAQItem {
  question: string;
  answer: string;
}

export interface HowToStep {
  name: string;
  text: string;
}

export interface ToolSeoData {
  seoTitle: string;
  metaDescription: string;
  keywords: string[];
  howToSteps: HowToStep[];
  faqs: FAQItem[];
  competitorComparison: {
    bloompdf: string;
    ilovepdf: string;
    adobeAcrobat: string;
  };
}

export const defaultCompetitorComparison = {
  bloompdf: "100% Free & Open Source on GitHub. In-browser execution ensures files never leave your device. Files up to 100 MB, 0 wait times, no paywalls or watermarks.",
  ilovepdf: "Closed-source, server-side processing requiring uploads of confidential files. Strict file size limits and daily task quotas on free tier.",
  adobeAcrobat: "Proprietary software with expensive monthly subscriptions ($19.99/mo). Requires account registration or cloud uploads.",
};

export const seoDataMap: Record<string, Omit<ToolSeoData, "howToSteps">> = {
  "merge-pdf": {
    seoTitle: "Merge PDF Files Online Free — Fast & 100% Secure | BloomPDF",
    metaDescription:
      "Combine multiple PDF files into one single document online with BloomPDF. 100% private in-browser processing — files are never uploaded to any server. Free alternative to iLovePDF & Adobe Acrobat.",
    keywords: [
      "merge PDF online",
      "combine PDF files",
      "join PDF documents",
      "free PDF merger",
      "merge PDF without uploading",
      "BloomPDF merge",
      "iLovePDF alternative merge",
    ],
    faqs: [
      {
        question: "Is BloomPDF Merge PDF free to use?",
        answer:
          "Yes, BloomPDF is 100% free with files up to 100 MB each and no daily limits, registration, or watermarks.",
      },
      {
        question: "How is BloomPDF safer than iLovePDF or Smallpdf?",
        answer:
          "Unlike iLovePDF and Smallpdf which upload your files to remote servers, BloomPDF processes your PDFs entirely inside your web browser using WebAssembly and pure TypeScript. Your files never touch any external server, guaranteeing total privacy.",
      },
      {
        question: "Can I reorder individual pages before merging?",
        answer:
          "Yes! You can drag and drop PDF files to change their sequence, or use our Organize PDF tool for page-level drag and drop.",
      },
      {
        question: "Does BloomPDF reduce quality when merging PDFs?",
        answer:
          "No. BloomPDF preserves 100% of original vector graphics, text formatting, embedded fonts, and image resolutions during the merge process.",
      },
    ],
    competitorComparison: {
      bloompdf: "Instant client-side merging with zero server uploads. Files up to 100 MB and 100% free.",
      ilovepdf: "Uploads PDFs to cloud servers. Free version limits number of files and total file size.",
      adobeAcrobat: "Requires paid subscription ($19.99/mo) or signing in to access web tools.",
    },
  },

  "compress-pdf": {
    seoTitle: "Compress PDF Online Free — Reduce PDF File Size | BloomPDF",
    metaDescription:
      "Shrink your PDF file size without losing quality using BloomPDF. Client-side optimization keeps your files private. Better than iLovePDF & Adobe Acrobat.",
    keywords: [
      "compress PDF online",
      "reduce PDF size",
      "shrink PDF file",
      "PDF size reducer",
      "compress PDF free",
      "BloomPDF compress",
    ],
    faqs: [
      {
        question: "Will compressing a PDF degrade text quality?",
        answer:
          "No. Text and drawings are never changed. Only pictures lose some detail, and hidden extras are removed.",
      },
      {
        question: "Can I compress password-protected PDFs?",
        answer:
          "Yes. Unlock it first with the Unlock PDF tool, using its password, then compress it.",
      },
      {
        question: "Why choose BloomPDF over Adobe Acrobat for compression?",
        answer:
          "BloomPDF offers instant compression in your browser without requiring account creation, subscription fees, or software installation.",
      },
    ],
    competitorComparison: {
      bloompdf: "Zero server storage. Finds the best picture quality for the size you need. Free, up to 100 MB.",
      ilovepdf: "Uploads files to remote servers. Retains files for 2 hours on server storage.",
      adobeAcrobat: "Requires Acrobat Pro license or free tier email registration with strict quota.",
    },
  },

  "split-pdf": {
    seoTitle: "Split PDF Online Free — Extract Pages from PDF | BloomPDF",
    metaDescription:
      "Split large PDF files into separate documents by page range, every N pages, or extract all pages. 100% secure in-browser PDF splitter by BloomPDF.",
    keywords: [
      "split PDF online",
      "extract pages from PDF",
      "separate PDF pages",
      "PDF splitter free",
      "divide PDF",
    ],
    faqs: [
      {
        question: "Can I extract specific page ranges from a PDF?",
        answer:
          "Yes! You can enter custom page numbers like '1-5, 8, 11-15' to extract exactly what you need.",
      },
      {
        question: "Are my documents saved on any server after splitting?",
        answer:
          "Never. BloomPDF runs 100% inside your Web browser memory. Your files are processed locally and discarded immediately upon closing the page.",
      },
    ],
    competitorComparison: defaultCompetitorComparison,
  },

  "edit-pdf": {
    seoTitle: "Free AI PDF Editor: Edit Text, Images and Pages | BloomPDF",
    metaDescription:
      "Edit PDF documents directly in your browser. Add text, draw shapes, insert signatures, highlight text, and annotate PDFs with BloomPDF. Free Acrobat alternative.",
    keywords: [
      "edit PDF online",
      "free AI PDF editor",
      "annotate PDF",
      "add text to PDF",
      "draw on PDF",
      "Adobe Acrobat alternative free",
    ],
    faqs: [
      {
        question: "Is BloomPDF a true free alternative to Adobe Acrobat Pro?",
        answer:
          "Yes. BloomPDF lets you edit, annotate, fill forms, draw, and highlight PDFs in your web browser for free without paywalls.",
      },
      {
        question: "Does editing a PDF in BloomPDF alter the original formatting?",
        answer:
          "No. BloomPDF overlays new elements smoothly onto the original vector layer while keeping underlying layout intact.",
      },
    ],
    competitorComparison: {
      bloompdf: "Full-featured AI PDF editor in the browser. No watermark, no registration, 100% free.",
      ilovepdf: "Basic annotation features; heavy text editing requires paid account.",
      adobeAcrobat: "Editing text requires Adobe Acrobat Pro ($19.99/month).",
    },
  },

  "pdf-to-word": {
    seoTitle: "Convert PDF to Word DOCX Online Free — Editable Text | BloomPDF",
    metaDescription:
      "Convert PDF files into fully editable Microsoft Word (.docx) documents. High accuracy layout preservation with BloomPDF. 100% private in-browser conversion.",
    keywords: [
      "convert PDF to Word",
      "PDF to DOCX online",
      "editable PDF to Word",
      "free PDF to Word converter",
      "BloomPDF to word",
    ],
    faqs: [
      {
        question: "Will the formatting of my PDF remain accurate in Word?",
        answer:
          "Usually very close. Fonts, colours, tables, pictures and page breaks are kept, and you can edit all of it. Magazine layouts, forms and maths may need tidying.",
      },
      {
        question: "Can I convert scanned PDFs to Word?",
        answer:
          "Yes. Run OCR PDF on the scan first, then convert that file. The words become ordinary text in Word.",
      },
    ],
    competitorComparison: defaultCompetitorComparison,
  },

  "word-to-pdf": {
    seoTitle: "Convert Word DOCX to PDF Online Free | BloomPDF",
    metaDescription:
      "Transform Microsoft Word (.doc, .docx) documents into crisp PDF files instantly with BloomPDF. High quality typography and layout preservation.",
    keywords: [
      "convert Word to PDF",
      "DOCX to PDF online",
      "Word document to PDF free",
      "BloomPDF word to pdf",
    ],
    faqs: [
      {
        question: "Is there any size limit for Word file conversion?",
        answer: "No, BloomPDF allows converting large Word documents free of charge.",
      },
    ],
    competitorComparison: defaultCompetitorComparison,
  },

  "ocr-pdf": {
    seoTitle: "OCR PDF Online Free — Make Scanned PDFs Searchable | BloomPDF",
    metaDescription:
      "Apply Optical Character Recognition (OCR) to scanned PDFs and images online with BloomPDF. Extract text or create searchable PDFs in 9+ languages.",
    keywords: [
      "OCR PDF online",
      "searchable PDF converter",
      "extract text from scanned PDF",
      "free OCR tool",
      "tesseract PDF OCR",
    ],
    faqs: [
      {
        question: "How does BloomPDF OCR preserve my document privacy?",
        answer:
          "BloomPDF runs Tesseract OCR engine directly inside your browser via WebAssembly (WASM). Your scanned document is processed locally on your machine without being sent to cloud servers.",
      },
      {
        question: "Which languages are supported?",
        answer:
          "BloomPDF supports English, Spanish, French, German, Chinese, Arabic, Hindi, Portuguese, and Japanese.",
      },
    ],
    competitorComparison: {
      bloompdf: "WASM-powered client-side OCR. 100% private, free, with no page quota.",
      ilovepdf: "OCR is restricted to paid premium subscribers.",
      adobeAcrobat: "Requires Adobe Acrobat Pro subscription ($19.99/mo).",
    },
  },

  "protect-pdf": {
    seoTitle: "Protect PDF with Password Online Free — Encrypt PDF | BloomPDF",
    metaDescription:
      "Secure your confidential PDF files with 128-bit or 256-bit AES encryption. Set owner & user passwords to restrict printing and editing with BloomPDF.",
    keywords: [
      "protect PDF password",
      "encrypt PDF online",
      "lock PDF file",
      "secure PDF document",
      "free PDF password protector",
    ],
    faqs: [
      {
        question: "What encryption standard does BloomPDF use?",
        answer: "BloomPDF uses industry-standard 128-bit and 256-bit AES encryption to lock your files.",
      },
      {
        question: "Can someone decrypt my password without the key?",
        answer: "No. Without the correct password, AES encrypted PDFs cannot be opened or read.",
      },
    ],
    competitorComparison: defaultCompetitorComparison,
  },

  "unlock-pdf": {
    seoTitle: "Unlock PDF Password Online Free — Remove PDF Restrictions | BloomPDF",
    metaDescription:
      "Remove password security and restrictions from protected PDF files online using BloomPDF. 100% private client-side decryption.",
    keywords: [
      "unlock PDF password",
      "remove PDF password",
      "decrypt PDF online",
      "unlock security PDF",
      "BloomPDF unlock",
    ],
    faqs: [
      {
        question: "Do I need the password to unlock my PDF?",
        answer: "Yes, you must provide the authorized password to decrypt legally protected PDF files.",
      },
    ],
    competitorComparison: defaultCompetitorComparison,
  },
};

export function getToolSeoData(slug: string, fallbackName: string, fallbackDesc: string): ToolSeoData {
  if (seoDataMap[slug]) {
    const [seoTitle, metaDescription] = toolMeta[slug] ?? [seoDataMap[slug].seoTitle, seoDataMap[slug].metaDescription];
    return { ...seoDataMap[slug], seoTitle, metaDescription, howToSteps: getSteps(slug) };
  }

  // Generative Fallback for tools without custom manual entries
  const formattedName = fallbackName || slug.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  
  return {
    seoTitle: toolMeta[slug]?.[0] ?? `${formattedName} Free Online | BloomPDF`,
    metaDescription: toolMeta[slug]?.[1] ?? fallbackDesc,
    keywords: [
      "open source PDF tool",
      "open source PDF editor",
      `${slug.replace(/-/g, " ")}`,
      `${formattedName} free`,
      `${formattedName} open source`,
      `${formattedName} online`,
      "BloomPDF open source tool",
      "free open source PDF tools",
    ],
    howToSteps: getSteps(slug),
    faqs: [
      {
        question: `Is ${formattedName} free?`,
        answer: "Yes. There's no account, no watermark and no daily limit. The code is open source, so anyone can check how it works.",
      },
      {
        question: "Is my file uploaded?",
        answer: "No. Your own browser does the work, so the file stays on your device from start to finish.",
      },
      {
        question: "How big can my file be?",
        answer: "Up to 100 MB. Very large files can be slow on an older phone or computer, because your device is doing the work.",
      },
    ],
    competitorComparison: defaultCompetitorComparison,
  };
}
