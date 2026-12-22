import { useId } from "react";

interface RadioCardOption {
  value: string;
  label: string;
  detail: string;
}

export function RadioCards({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: RadioCardOption[];
  value: string;
  onChange: (value: string) => void;
}) {
  const groupId = useId();

  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-semibold text-slate-900">{label}</legend>
      <div className="grid grid-cols-2 gap-2">
        {options.map((option) => {
          const detailId = `${groupId}-${option.value}-detail`;
          return (
            <label
              key={option.value}
              className="flex min-w-0 cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 transition-colors hover:border-slate-300 has-checked:border-blue-300 has-checked:bg-blue-50/70 has-focus-visible:ring-2 has-focus-visible:ring-blue-600 has-focus-visible:ring-offset-2"
            >
              <input
                type="radio"
                name={groupId}
                value={option.value}
                checked={value === option.value}
                onChange={() => onChange(option.value)}
                aria-label={option.label}
                aria-describedby={detailId}
                className="mt-0.5 size-3.5 shrink-0 accent-blue-600 outline-none"
              />
              <span className="min-w-0">
                <span className="block text-sm font-medium leading-snug text-slate-900">{option.label}</span>
                <span id={detailId} className="mt-0.5 block text-xs leading-snug text-slate-600">{option.detail}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
