import sizes from "./guides/images.json";

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const headingId = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Text of the second-level headings, for a list of contents. */
export const headings = (md: string) => [...md.matchAll(/^## (.+)$/gm)].map((m) => ({ text: m[1], id: headingId(m[1]) }));

export function imageSize(name: string): [number, number] {
  const size = (sizes as unknown as Record<string, [number, number]>)[name];
  if (!size) throw new Error(`No guide picture called "${name}"`);
  return size;
}

function inline(text: string): string {
  // Code first, so stars and brackets inside it are left alone.
  return text
    .split(/(`[^`]+`)/)
    .map((part) => {
      if (/^`.+`$/.test(part)) return `<code>${escape(part.slice(1, -1))}</code>`;
      return escape(part)
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/(^|[\s(])[*_]([^*_\s][^*_]*?)[*_](?=[\s).,;:!?]|$)/g, "$1<em>$2</em>")
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label: string, href: string) => (href.startsWith("/") ? `<a href="${href}">${label}</a>` : `<a href="${href}" rel="noopener">${label}</a>`));
    })
    .join("");
}

const listType = (l: string) => (/^[-*]\s/.test(l.trim()) ? "ul" : /^\d+\.\s/.test(l.trim()) ? "ol" : "");

/** The small part of Markdown our guides use, turned into HTML. */
export function renderMarkdown(md: string): string {
  const lines = md.trim().split("\n");
  let html = "";
  let list = "";
  let inTable = false;
  const closeList = () => {
    if (list) html += `</${list}>`;
    list = "";
  };
  const closeTable = () => {
    if (inTable) html += "</tbody></table></div>";
    inTable = false;
  };

  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (!line) {
      // Items separated by blank lines are still one list.
      const next = lines.slice(i + 1).find((l) => l.trim());
      if (list && listType(next ?? "") !== list) closeList();
      return closeTable();
    }
    if (/^\|[\s-:|]+\|$/.test(line)) return;
    if (line.startsWith("|") && line.endsWith("|")) {
      closeList();
      const cells = line.slice(1, -1).split("|").map((c) => inline(c.trim()));
      if (inTable) {
        html += `<tr>${cells.map((c) => `<td>${c}</td>`).join("")}</tr>`;
      } else {
        inTable = true;
        const wide = cells.length > 3 ? ' class="wide"' : "";
        html += `<div class="table-scroll" tabindex="0" role="region" aria-label="Table"><table${wide}><thead><tr>${cells.map((c) => `<th scope="col">${c}</th>`).join("")}</tr></thead><tbody>`;
      }
      return;
    }
    closeTable();

    const heading = line.match(/^(##|###) (.+)$/);
    const image = line.match(/^!\[(.+)\]\((.+)\)$/);
    const type = listType(line);
    if (type) {
      if (type !== list) {
        closeList();
        html += `<${type}>`;
        list = type;
      }
      html += `<li>${inline(line.replace(/^([-*]|\d+\.)\s/, ""))}</li>`;
      return;
    }
    closeList();
    if (heading) {
      const tag = heading[1].length === 2 ? "h2" : "h3";
      html += `<${tag} id="${headingId(heading[2])}">${inline(heading[2])}</${tag}>`;
    } else if (image) {
      const [w, h] = imageSize(image[2]);
      html += `<figure><img src="/guides/${image[2]}.webp" alt="${escape(image[1])}" width="${w}" height="${h}" loading="lazy" decoding="async"></figure>`;
    } else if (line.startsWith(">")) {
      html += `<blockquote>${inline(line.slice(1).trim())}</blockquote>`;
    } else {
      html += `<p>${inline(line)}</p>`;
    }
  });
  closeList();
  closeTable();
  return html;
}
