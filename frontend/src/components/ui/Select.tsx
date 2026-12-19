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
  surface = 'light',
  id,
  className = '',
  'aria-label': ariaLabel,
}: SelectProps) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const isDark = surface === 'dark';

  return (
    <div className={cn('relative', className)}>
      {label && (
        <label
          htmlFor={selectId}
          className={cn(
            'mb-1.5 block text-[11px] font-semibold tracking-wider uppercase',
            isDark ? 'text-[#FAF7EF]/85' : 'text-[#242923]'
          )}
        >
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
            'w-full cursor-pointer appearance-none rounded-md border py-2.5 pr-9 pl-3.5 text-sm font-medium transition outline-none disabled:cursor-not-allowed disabled:opacity-55',
            isDark
              ? 'border-[#B9A16A]/35 bg-[#183629] text-[#FAF7EF] hover:border-[#B9A16A]/70 focus:border-[#B9A16A] focus:ring-2 focus:ring-[#B9A16A]/25'
              : 'border-[#242923]/20 bg-[#FAF7EF] text-[#242923] hover:border-[#183629]/45 focus:border-[#183629] focus:ring-2 focus:ring-[#183629]/15',
            error && '!border-[#C96D61]'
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
          className={cn(
            'pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2',
            isDark ? 'text-[#B9A16A]' : 'text-[#556348]'
          )}
        />
      </div>
      {error && (
        <p
          role="alert"
          className={cn('mt-1 text-xs', isDark ? 'text-[#F0A49A]' : 'text-[#C96D61]')}
        >
          {error}
        </p>
      )}
      {!error && hint && (
        <p className={cn('mt-1 text-xs', isDark ? 'text-[#FAF7EF]/65' : 'text-[#242923]/70')}>
          {hint}
        </p>
      )}
    </div>
  );
}
