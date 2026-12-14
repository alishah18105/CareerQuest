import ReactMarkdown from 'react-markdown';

function isSafeHref(href) {
  if (!href || typeof href !== 'string') return false;
  const trimmed = href.trim();
  if (trimmed.startsWith('#') || trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return ['http:', 'https:', 'mailto:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

function splitTableRow(line) {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

const SEPARATOR_ROW_RE = /^\s*\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$/;

/**
 * Splits markdown into prose chunks and standard pipe-table blocks,
 * ignoring pipe syntax inside fenced code blocks.
 */
function segmentMarkdownWithTables(content) {
  const lines = String(content || '').split('\n');
  const segments = [];
  let textBuffer = [];
  let inCodeFence = false;

  const flushText = () => {
    if (textBuffer.length > 0) {
      segments.push({ type: 'markdown', content: textBuffer.join('\n') });
      textBuffer = [];
    }
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    if (/^\s*```/.test(line)) {
      inCodeFence = !inCodeFence;
      textBuffer.push(line);
      continue;
    }

    if (
      !inCodeFence &&
      line.includes('|') &&
      i + 1 < lines.length &&
      SEPARATOR_ROW_RE.test(lines[i + 1])
    ) {
      flushText();
      const headers = splitTableRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes('|') && !/^\s*$/.test(lines[i])) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      i -= 1;
      segments.push({ type: 'table', headers, rows });
      continue;
    }

    textBuffer.push(line);
  }

  flushText();
  return segments;
}

const MARKDOWN_COMPONENTS = {
  h1: ({ children }) => (
    <h1 className="font-display mt-3 text-sm font-bold text-[var(--cq-text)] first:mt-0">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="font-display mt-3 text-[13px] font-bold text-[var(--cq-text)] first:mt-0">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="font-display mt-2.5 text-xs font-bold text-[var(--cq-text)] first:mt-0">
      {children}
    </h3>
  ),
  p: ({ children }) => <p className="leading-relaxed break-words">{children}</p>,
  ul: ({ children }) => <ul className="list-disc space-y-1 pl-4 break-words">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal space-y-1 pl-4 break-words">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  strong: ({ children }) => (
    <strong className="font-semibold text-[var(--cq-text)]">{children}</strong>
  ),
  em: ({ children }) => <em className="italic">{children}</em>,
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-[var(--cq-brand)] pl-3 text-[var(--cq-text-secondary)] italic">
      {children}
    </blockquote>
  ),
  code: ({ className, children }) => {
    const isBlock = Boolean(className) || String(children || '').includes('\n');
    if (isBlock) {
      return (
        <pre className="my-2 overflow-x-auto rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-3 font-mono text-[11px] leading-relaxed text-[var(--cq-text)]">
          <code>{children}</code>
        </pre>
      );
    }
    return (
      <code className="rounded bg-[var(--cq-brand-soft)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]">
        {children}
      </code>
    );
  },
  a: ({ href, children }) => {
    if (!isSafeHref(href)) {
      return <span className="underline">{children}</span>;
    }
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-[var(--cq-brand)] underline underline-offset-2 hover:text-[var(--cq-brand-hover)] dark:text-[#C4B5FD]"
      >
        {children}
      </a>
    );
  },
};

const INLINE_CELL_COMPONENTS = {
  ...MARKDOWN_COMPONENTS,
  p: ({ children }) => <>{children}</>,
};

export function MarkdownContent({ content }) {
  const segments = segmentMarkdownWithTables(content);

  return (
    <div className="cq-markdown min-w-0 space-y-2.5 text-xs leading-relaxed break-words sm:text-[13px]">
      {segments.map((seg, idx) => {
        if (seg.type === 'table') {
          return (
            <div
              key={`tbl-${idx}`}
              className="my-2 overflow-x-auto rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)]"
            >
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--cq-border)] bg-[var(--cq-elevated)]/80">
                    {seg.headers.map((header, hIdx) => (
                      <th
                        key={hIdx}
                        className="px-3 py-2 font-semibold text-[var(--cq-text)]"
                      >
                        <ReactMarkdown components={INLINE_CELL_COMPONENTS}>
                          {header}
                        </ReactMarkdown>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cq-border)]">
                  {seg.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-[var(--cq-elevated)]/40">
                      {seg.headers.map((_, cIdx) => (
                        <td
                          key={cIdx}
                          className="px-3 py-2 align-top text-[var(--cq-text-secondary)]"
                        >
                          <ReactMarkdown components={INLINE_CELL_COMPONENTS}>
                            {row[cIdx] || ''}
                          </ReactMarkdown>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        return (
          <ReactMarkdown key={`md-${idx}`} components={MARKDOWN_COMPONENTS}>
            {seg.content}
          </ReactMarkdown>
        );
      })}
    </div>
  );
}
