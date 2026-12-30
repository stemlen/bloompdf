export interface GuideStep {
  title: string;
  text: string;
  /** Name of a picture in public/guides, without the ending. */
  image?: string;
  alt?: string;
}

export interface GuideQuestion {
  q: string;
  a: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  /** Title for search results, up to about 60 characters. Falls back to `title`. */
  seoTitle?: string;
  description: string;
  date: string; // ISO date string
  /** Day the guide was last changed, if later than `date`. */
  updated?: string;
  author: string;
  readTime: string;
  category: string;
  tags: string[];
  relatedTools: string[]; // tool slugs
  /** The question in the title, answered in two or three sentences. */
  answer?: string;
  /** The tool this guide teaches. Its tool page links back here. */
  tool?: string;
  steps?: GuideStep[];
  content: string; // markdown content
  faqs?: GuideQuestion[];
  /** Names and links of products compared, for structured data. */
  compared?: { name: string; url: string }[];
}

type Step = [title: string, text: string, image?: string, alt?: string];

export interface GuideInput extends Omit<BlogPost, "date" | "author" | "readTime" | "steps" | "faqs"> {
  date?: string;
  updated?: string;
  steps?: Step[];
  faqs: [question: string, answer: string][];
}

/** Fills in what every guide shares, and works out the reading time. */
export function guide({ steps, faqs, ...g }: GuideInput): BlogPost {
  const words = [g.answer, g.content, ...(steps ?? []).flat(), ...faqs.flat()].join(" ").split(/\s+/).length;
  return {
    ...g,
    date: g.date ?? "2026-12-24",
    author: "BloomPDF Team",
    readTime: `${Math.max(2, Math.round(words / 220))} min read`,
    steps: steps?.map(([title, text, image, alt]) => ({ title, text, image, alt })),
    faqs: faqs.map(([q, a]) => ({ q, a })),
  };
}
