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
    <div className="panel overflow-hidden border-slate-800/90">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-slate-800/40"
      >
        <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
          <BookOpen className="h-3.5 w-3.5" />
          {title}
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 text-slate-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-400" />
        )}
      </button>
      {open && (
        <div className="grid gap-4 border-t border-slate-800/80 bg-slate-950/40 p-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div key={item.heading} className="space-y-1">
              <h4 className="text-xs font-semibold text-slate-200">{item.heading}</h4>
              <p className="text-xs leading-relaxed text-slate-400">{item.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
