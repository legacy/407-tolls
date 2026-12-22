"use client";

import { useState, useMemo, useRef, useCallback, type ReactNode } from "react";
import { Combobox, ComboboxButton, ComboboxInput, ComboboxOptions, ComboboxOption, Description, Field } from "@headlessui/react";

export interface SearchableSelectOption {
  id: string;
  label: string;
  searchText: string;
}

export function SearchableSelect<T extends SearchableSelectOption>({
  options,
  value,
  onChange,
  placeholder = "Search...",
  label,
  error,
  suggestedId,
  renderOption,
}: {
  options: T[];
  value: string;
  onChange: (id: string) => void;
  placeholder?: string;
  label: string;
  error?: string;
  suggestedId?: string;
  renderOption?: (option: T, suggested: boolean) => ReactNode;
}) {
  const [query, setQuery] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const justSelectedRef = useRef(false);

  const selected = useMemo(() => options.find((o) => o.id === value) ?? null, [options, value]);

  const filtered = useMemo(() => {
    const search = query?.toLowerCase() ?? "";
    const matches = options.filter((option) =>
      (!error || option.id !== value) && option.searchText.toLowerCase().includes(search),
    );
    const suggested = matches.find((option) => option.id === suggestedId);
    return suggested ? [suggested, ...matches.filter((option) => option !== suggested)] : matches;
  }, [query, options, error, value, suggestedId]);

  const handleSelect = useCallback(
    (o: T | null) => {
      if (!o) return;
      onChange(o.id);
      setQuery(null);
      justSelectedRef.current = true;
      setTimeout(() => {
        inputRef.current?.blur();
        justSelectedRef.current = false;
      }, 0);
    },
    [onChange],
  );

  const handleFocus = useCallback((e: React.FocusEvent<HTMLInputElement>) => {
    if (justSelectedRef.current) {
      e.target.blur();
      return;
    }
    e.target.select();
  }, []);

  return (
    <Field>
      <Combobox value={selected} onChange={handleSelect} onClose={() => setQuery(null)} immediate>
        <div className="relative">
          <div className="flex items-center gap-2">
            <ComboboxInput
              ref={inputRef}
              aria-label={label}
              aria-invalid={error ? true : undefined}
              className="block min-w-0 flex-1 cursor-pointer appearance-none bg-transparent text-sm text-slate-900 placeholder:text-slate-600 focus:outline-none"
              value={query ?? selected?.label ?? ""}
              displayValue={(o: T | null) => o?.label ?? ""}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={handleFocus}
              placeholder={placeholder}
            />
            {error && (
              <ComboboxButton
                className="group -my-1.5 inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-md px-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                {suggestedId ? "See suggestion" : "See options"}
                <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 group-data-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m6 8 4 4 4-4" />
                </svg>
              </ComboboxButton>
            )}
          </div>

          {error && (
            <Description role="status" className="mt-1 flex items-center gap-1.5 pr-9 text-xs leading-5 text-red-700">
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.4">
                <circle cx="8" cy="8" r="6" />
                <path d="M8 5v3m0 2.5h.01" strokeLinecap="round" />
              </svg>
              {error}
            </Description>
          )}

          <ComboboxOptions className="absolute left-0 right-0 z-50 mt-2 max-h-52 overflow-y-auto overflow-x-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
            {filtered.length === 0 ? (
              <div className="px-3 py-2 text-xs text-slate-600">No results</div>
            ) : (
              filtered.map((o) => (
                <ComboboxOption
                  key={o.id}
                  value={o}
                  className="cursor-pointer px-3 py-2 data-[focus]:bg-blue-50 data-[selected]:bg-blue-50"
                >
                  {renderOption ? renderOption(o, o.id === suggestedId) : (
                    <div className="text-sm text-slate-900">{o.label}</div>
                  )}
                </ComboboxOption>
              ))
            )}
          </ComboboxOptions>
        </div>
      </Combobox>
    </Field>
  );
}
