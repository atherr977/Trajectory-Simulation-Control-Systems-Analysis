interface NumberFieldProps {
  label: string;
  value: number;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
}

export function NumberField({ label, value, unit, min, max, step = 0.1, onChange }: NumberFieldProps) {
  return (
    <label className="block space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-medium" style={{ color: 'var(--text-secondary)' }}>
          {label}
        </span>
        {unit && (
          <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>
            {unit}
          </span>
        )}
      </div>
      <input
        type="number"
        value={Number.isFinite(value) ? value : 0}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          const v = parseFloat(e.target.value);
          if (Number.isFinite(v)) onChange(v);
        }}
        className="field-input"
      />
    </label>
  );
}
