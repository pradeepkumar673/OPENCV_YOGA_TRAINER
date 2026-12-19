import { useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps {
  label?: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  disabled?: boolean;
  surface?: 'dark' | 'light';
  id?: string;
  className?: string;
  'aria-label'?: string;
}

export function Select({
  label,
  options,
  value,
  onChange,
  error,
  hint,
  disabled = false,
  id,
  className = '',
  'aria-label': ariaLabel,
}: SelectProps) {
  const generatedId = useId();
  const selectId = id || generatedId;

  return (
    <div className={cn('relative', className)}>
      {label && (
        <label htmlFor={selectId} className="mb-1.5 block text-xs font-medium text-[#202824]">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={selectId}
          value={value}
          disabled={disabled}
          aria-label={ariaLabel}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error)}
          className={cn(
            'w-full cursor-pointer appearance-none rounded-lg border border-[#DCE5DE] bg-[#FFFFFF] py-2.5 pr-9 pl-3.5 text-sm font-medium text-[#202824] transition outline-none hover:border-[#858D87] focus:border-[#315C47] focus:ring-2 focus:ring-[#315C47]/20 disabled:cursor-not-allowed disabled:bg-[#EFEFEB] disabled:opacity-60',
            error && '!border-[#D96B65]'
          )}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#58605B]"
        />
      </div>
      {error && (
        <p role="alert" className="mt-1 text-xs text-[#D96B65]">
          {error}
        </p>
      )}
      {!error && hint && <p className="mt-1 text-xs text-[#58605B]">{hint}</p>}
    </div>
  );
}
