export interface Category {
  id: string;
  /** Written as something a person wants to do, not as a feature name. */
  label: string;
  description: string;
}

export const categories: Category[] = [
  { id: "organize", label: "Arrange pages", description: "Join, split and reorder the pages of your documents." },
  { id: "optimize", label: "Shrink or repair", description: "Make a file small enough to email, or fix one that won't open." },
  { id: "convert-to", label: "Turn a file into a PDF", description: "Photos, Word, Excel, PowerPoint and more." },
  { id: "convert-from", label: "Turn a PDF into something else", description: "Get an editable or shareable copy." },
  { id: "edit", label: "Change a PDF", description: "Add to, turn or trim the pages." },
  { id: "security", label: "Sign and protect", description: "Fill in forms, add a signature, set or remove a password." },
  { id: "intelligence", label: "Read scanned pages", description: "Turn a picture of text into real text." },
];

export function getCategoryById(id: string): Category | undefined {
  return categories.find((c) => c.id === id);
}
