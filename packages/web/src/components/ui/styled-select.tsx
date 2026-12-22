"use client";

import { useId, useMemo } from "react";
import { Label, Listbox, ListboxButton, ListboxOptions, ListboxOption } from "@headlessui/react";

export interface StyledSelectOption {
  value: string;
  label: string;
}

export function StyledSelect({
  label,
  options,
  value,
  onChange,
  placeholder = "Choose a time",
  error,
}: {
  label?: string;
  options: StyledSelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
}) {
  const errorId = useId();
  const selected = useMemo(() => options.find((o) => o.value === value), [options, value]);

  return (
    <div>
      <Listbox value={value} onChange={onChange}>
        {label && <Label className="mb-1 block text-xs font-medium text-slate-600">{label}</Label>}
        <div className="relative">
          <ListboxButton
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={`flex w-full cursor-pointer items-center justify-between rounded-lg border bg-white px-3 py-2 text-left text-sm text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 ${error ? "border-rose-400" : "border-slate-200 hover:border-slate-300"}`}
          >
            <span className="truncate">{selected?.label ?? (value || placeholder)}</span>
            <svg
              className="h-4 w-4 shrink-0 text-slate-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </ListboxButton>

          <ListboxOptions className="absolute z-50 mt-1 max-h-52 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg focus:outline-none">
            {options.map((o) => (
              <ListboxOption
                key={o.value}
                value={o.value}
                className="cursor-pointer px-3 py-2 text-sm text-slate-900 data-[focus]:bg-blue-50 data-[selected]:font-medium data-[selected]:text-blue-700"
              >
                {o.label}
              </ListboxOption>
            ))}
          </ListboxOptions>
        </div>
      </Listbox>
      {error && <p id={errorId} className="mt-1.5 text-xs text-rose-700">{error}</p>}
    </div>
  );
}
