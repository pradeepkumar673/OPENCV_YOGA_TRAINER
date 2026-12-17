import { useId } from 'react';
import { ChevronDown, Flower2 } from 'lucide-react';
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
}

export function Select({
  label,
  options,
  value,
  onChange,
  error,
  hint,
  disabled = false,
  surface = 'dark',
  id,
  className = '',
}: SelectProps) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const isLight = surface === 'light';

  return (
    <div className={cn('relative', className)}>
      {label && (
        <label
          htmlFor={selectId}
          className={cn(
            'mb-1.5 block text-xs font-semibold tracking-wider uppercase',
            isLight ? 'text-[#5A5244]' : 'text-[#C9D2C4]'
          )}
        >
          {label}
        </label>
      )}
      <div className="relative">
        <Flower2
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#AA8950]"
        />
        <select
          id={selectId}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error)}
          className={cn(
            'w-full cursor-pointer appearance-none rounded-lg border-2 py-2.5 pr-9 pl-9 text-sm font-semibold transition outline-none disabled:cursor-not-allowed disabled:opacity-50',
            isLight
              ? 'border-[#211F1B] bg-[#FAF6EC] text-[#211F1B] shadow-[3px_3px_0_#AA8950] hover:bg-[#F1E8D2] focus-visible:ring-2 focus-visible:ring-[#294C36]/45'
              : 'border-[#AA8950]/75 bg-[#14231B] text-[#FAF6EC] shadow-[3px_3px_0_#203B2B] hover:border-[#E9A6B7] focus-visible:ring-2 focus-visible:ring-[#E9A6B7]/45',
            error && '!border-[#A94C36]'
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
          className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#AA8950]"
        />
      </div>
      {error && (
        <p
          role="alert"
          className={cn('mt-1 text-xs', isLight ? 'text-[#A94C36]' : 'text-[#e89888]')}
        >
          {error}
        </p>
      )}
      {!error && hint && (
        <p className={cn('mt-1 text-xs', isLight ? 'text-[#5A5244]' : 'text-[#8F9B8A]')}>{hint}</p>
      )}
    </div>
  );
}
