import type { ReactNode } from "react";

/** Merender teks markdown sederhana (judul ##/###, daftar -, dan **tebal**) ke JSX aman tanpa HTML mentah. */
function renderInlineBold(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*\n]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-navy-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function SafeMarkdown({ text, className }: { text: string; className?: string }) {
  const lines = text.replaceAll("\r\n", "\n").split("\n");
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let paragraphLines: string[] = [];
  let keyCounter = 0;

  const flushParagraph = () => {
    if (paragraphLines.length === 0) return;
    const joined = paragraphLines.join(" ").trim();
    if (joined) {
      blocks.push(
        <p key={`p-${keyCounter++}`} className="leading-relaxed text-charcoal">
          {renderInlineBold(joined)}
        </p>,
      );
    }
    paragraphLines = [];
  };

  const flushList = () => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`ul-${keyCounter++}`} className="list-disc space-y-1.5 pl-6 text-charcoal">
        {listItems.map((item, i) => (
          <li key={i} className="leading-relaxed">
            {renderInlineBold(item)}
          </li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }

    if (line.startsWith("### ")) {
      flushParagraph();
      flushList();
      blocks.push(
        <h3
          key={`h3-${keyCounter++}`}
          className="pt-2 font-serif text-lg font-semibold text-navy-900"
        >
          {line.slice(4).trim()}
        </h3>,
      );
      continue;
    }

    if (line.startsWith("## ")) {
      flushParagraph();
      flushList();
      blocks.push(
        <h2
          key={`h2-${keyCounter++}`}
          className="pt-3 font-serif text-xl font-semibold text-navy-900"
        >
          {line.slice(3).trim()}
        </h2>,
      );
      continue;
    }

    if (line.startsWith("- ") || line.startsWith("* ")) {
      flushParagraph();
      listItems.push(line.slice(2).trim());
      continue;
    }

    flushList();
    paragraphLines.push(line);
  }

  flushParagraph();
  flushList();

  return <div className={className ?? "space-y-4"}>{blocks}</div>;
}
