import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface SearchableSelectBaseProps {
  label?: string;
  required?: boolean;
  placeholder?: string;
  options: string[];
  error?: string;
  helperText?: string;
  disabled?: boolean;
  className?: string;
}

interface SingleSelectProps extends SearchableSelectBaseProps {
  multiple?: false;
  value: string;
  onChange: (value: string) => void;
}

interface MultiSelectProps extends SearchableSelectBaseProps {
  multiple: true;
  value: string[];
  onChange: (value: string[]) => void;
}

export type SearchableSelectProps = SingleSelectProps | MultiSelectProps;

export const SearchableSelect: React.FC<SearchableSelectProps> = (props) => {
  const {
    label,
    required,
    placeholder = 'Search and select...',
    options,
    error,
    helperText,
    disabled,
    className,
    multiple,
  } = props;

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.toLowerCase().includes(q));
  }, [options, query]);

  const handleSelectSingle = (opt: string) => {
    if (props.multiple !== true) {
      (props as SingleSelectProps).onChange(opt);
      setIsOpen(false);
      setQuery('');
    }
  };

  const handleToggleMulti = (opt: string) => {
    if (props.multiple === true) {
      const multi = props as MultiSelectProps;
      const current = multi.value;
      const next = current.includes(opt)
        ? current.filter((item) => item !== opt)
        : [...current, opt];
      multi.onChange(next);
    }
  };

  const handleRemoveChip = (e: React.MouseEvent, opt: string) => {
    e.stopPropagation();
    if (props.multiple === true) {
      const multi = props as MultiSelectProps;
      multi.onChange(multi.value.filter((item) => item !== opt));
    }
  };

  return (
    <div ref={wrapperRef} className={cn('relative', className)}>
      {label && (
        <label className="block text-xs font-semibold text-gray-700 mb-1.5">
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
      )}

      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={cn(
          'w-full min-h-[42px] px-3.5 py-2 rounded-xl border bg-white text-left text-sm transition-all flex items-center justify-between gap-2 shadow-xs',
          isOpen
            ? 'border-emerald-600 ring-2 ring-emerald-500/20'
            : error
            ? 'border-rose-400 bg-rose-50/30'
            : 'border-gray-200 hover:border-emerald-400',
          disabled && 'bg-gray-50 text-gray-400 cursor-not-allowed'
        )}
      >
        <div className="flex-1 flex flex-wrap gap-1.5 items-center min-w-0">
          {multiple ? (
            props.value.length > 0 ? (
              props.value.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200"
                >
                  <span className="truncate max-w-[140px]">{item}</span>
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => handleRemoveChip(e, item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleRemoveChip(e as any, item);
                    }}
                    className="hover:text-emerald-950 rounded-full p-0.5"
                    aria-label={`Remove ${item}`}
                  >
                    <X className="w-3 h-3" />
                  </span>
                </span>
              ))
            ) : (
              <span className="text-gray-400 text-xs">{placeholder}</span>
            )
          ) : props.value ? (
            <span className="text-gray-900 font-medium truncate text-xs sm:text-sm">
              {props.value}
            </span>
          ) : (
            <span className="text-gray-400 text-xs">{placeholder}</span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {props.multiple !== true && props.value && !disabled && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                (props as SingleSelectProps).onChange('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.stopPropagation();
                  (props as SingleSelectProps).onChange('');
                }
              }}
              className="p-0.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              aria-label="Clear selection"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown
            className={cn(
              'w-4 h-4 text-gray-400 transition-transform duration-200',
              isOpen && 'rotate-180 text-emerald-600'
            )}
          />
        </div>
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 bg-white rounded-2xl border border-gray-200 shadow-xl overflow-hidden animate-wizard-step">
          <div className="p-2 border-b border-gray-100 bg-gray-50/70">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type to filter options..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white rounded-lg border border-gray-200 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <ul className="max-h-56 overflow-y-auto py-1 divide-y divide-gray-50">
            {filtered.length === 0 ? (
              <li className="px-4 py-3 text-xs text-gray-500 text-center">
                No matches found for &ldquo;{query}&rdquo;
              </li>
            ) : (
              filtered.map((opt) => {
                const isSelected = multiple ? props.value.includes(opt) : props.value === opt;
                return (
                  <li key={opt}>
                    <button
                      type="button"
                      onClick={() => (multiple ? handleToggleMulti(opt) : handleSelectSingle(opt))}
                      className={cn(
                        'w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between gap-2 transition-colors',
                        isSelected
                          ? 'bg-emerald-50 text-emerald-900 font-semibold'
                          : 'text-gray-700 hover:bg-gray-50'
                      )}
                    >
                      <span className="truncate">{opt}</span>
                      {isSelected && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>

          {multiple && (
            <div className="px-3 py-2 border-t border-gray-100 bg-gray-50/70 flex items-center justify-between text-[11px]">
              <span className="text-gray-500">{props.value.length} selected</span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
              >
                Done
              </button>
            </div>
          )}
        </div>
      )}

      {error && <p className="text-[11px] text-rose-600 font-medium mt-1">{error}</p>}
      {!error && helperText && <p className="text-[11px] text-gray-500 mt-1">{helperText}</p>}
    </div>
  );
};
