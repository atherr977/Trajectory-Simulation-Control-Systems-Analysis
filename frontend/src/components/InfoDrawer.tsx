import { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp } from 'lucide-react';

interface InfoItem {
  heading: string;
  body: string;
}

interface InfoDrawerProps {
  title: string;
  items: InfoItem[];
  defaultOpen?: boolean;
}

export function InfoDrawer({ title, items, defaultOpen = false }: InfoDrawerProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="panel overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-slate-500/5"
      >
        <span
          className="flex items-center gap-2 text-xs font-semibold"
          style={{ color: 'var(--text-primary)' }}
        >
          <BookOpen className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
          {title}
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
        ) : (
          <ChevronDown className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
        )}
      </button>
      {open && (
        <div
          className="grid gap-5 border-t p-4 md:grid-cols-2 lg:grid-cols-3"
          style={{
            borderColor: 'var(--border-color)',
            backgroundColor: 'var(--bg-inset)',
          }}
        >
          {items.map((item) => (
            <div key={item.heading} className="space-y-1">
              <h4 className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                {item.heading}
              </h4>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {item.body}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
