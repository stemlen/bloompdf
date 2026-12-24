/**
 * handoff.ts
 * Carries files chosen on the home page into the tool the person picks next.
 * They stay in this tab's memory: nothing is uploaded or written to storage.
 */
let pending: File[] = [];

export function setHandoff(files: File[]) {
  pending = files;
}

/**
 * Feeds any waiting files into the tool's own file input, so every tool gets
 * them exactly as if they had been chosen there. Returns a cleanup function.
 */
export function deliverHandoff(container: HTMLElement): () => void {
  if (pending.length === 0) return () => {};
  let tries = 0;
  const timer = setInterval(() => {
    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    if (input) {
      clearInterval(timer);
      const files = pending;
      pending = [];
      const transfer = new DataTransfer();
      (input.multiple ? files : files.slice(0, 1)).forEach((f) => transfer.items.add(f));
      input.files = transfer.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    } else if (++tries > 200) {
      clearInterval(timer);
      pending = [];
    }
  }, 50);
  return () => clearInterval(timer);
}
