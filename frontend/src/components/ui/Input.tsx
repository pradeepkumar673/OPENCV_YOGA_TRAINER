import {
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { Eye, EyeOff, Search, X, type LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';

type SurfaceMode = 'dark' | 'light';

function surfaceClasses(_surface: SurfaceMode) {
  return {
    label: 'text-[#202824]',
    field:
      'border-[#DCE5DE] bg-[#FFFFFF] text-[#202824] placeholder:text-[#58605B]/65 hover:border-[#858D87] focus:border-[#315C47] focus:ring-2 focus:ring-[#315C47]/20',
    hint: 'text-[#58605B]',
    error: 'text-[#D96B65]',
    icon: 'text-[#58605B]',
    toggle: 'text-[#58605B] hover:text-[#202824]',
  };
}

function FieldFeedback({
  hint,
  error,
  styles,
}: {
  hint?: string;
  error?: string;
  styles: ReturnType<typeof surfaceClasses>;
}) {
  if (error) {
    return (
      <p role="alert" className={cn('mt-1 text-xs', styles.error)}>
        {error}
      </p>
    );
  }
  if (hint) {
    return <p className={cn('mt-1 text-xs', styles.hint)}>{hint}</p>;
  }
  return null;
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  surface?: SurfaceMode;
  error?: string;
  hint?: string;
  leftIcon?: LucideIcon;
  rightAddon?: ReactNode;
  inputClassName?: string;
}

export function Input({
  label,
  id,
  type = 'text',
  surface = 'light',
  error,
  hint,
  leftIcon: LeftIcon,
  rightAddon,
  className = '',
  inputClassName = '',
  ...rest
}: InputProps) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const styles = surfaceClasses(surface);

  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className={cn('mb-1.5 block text-xs font-medium', styles.label)}>
          {label}
        </label>
      )}
      <div className="relative">
        {LeftIcon && (
          <LeftIcon
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2',
              styles.icon
            )}
          />
        )}
        <input
          id={inputId}
          type={type}
          aria-invalid={Boolean(error)}
          className={cn(
            'w-full rounded-lg border py-2.5 text-sm transition outline-none disabled:cursor-not-allowed disabled:bg-[#EFEFEB] disabled:opacity-60',
            LeftIcon ? 'pl-9' : 'pl-3.5',
            rightAddon ? 'pr-10' : 'pr-3.5',
            styles.field,
            error && '!border-[#D96B65]',
            inputClassName
          )}
          {...rest}
        />
        {rightAddon}
      </div>
      <FieldFeedback hint={hint} error={error} styles={styles} />
    </div>
  );
}

export function PasswordInput({
  label = 'Password',
  surface = 'light',
  disabled = false,
  ...rest
}: Omit<InputProps, 'type' | 'rightAddon'>) {
  const [visible, setVisible] = useState(false);
  const styles = surfaceClasses(surface);

  return (
    <Input
      label={label}
      surface={surface}
      disabled={disabled}
      type={visible ? 'text' : 'password'}
      rightAddon={
        <button
          type="button"
          disabled={disabled}
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className={cn(
            'absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 transition disabled:pointer-events-none disabled:opacity-40',
            styles.toggle
          )}
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      }
      {...rest}
    />
  );
}

export interface SearchInputProps extends Omit<InputProps, 'type' | 'leftIcon' | 'rightAddon'> {
  onClear?: () => void;
}

export function SearchInput({
  label = 'Search',
  value = '',
  onClear,
  surface = 'light',
  disabled = false,
  ...rest
}: SearchInputProps) {
  const styles = surfaceClasses(surface);
  const hasValue = String(value).length > 0;

  return (
    <Input
      label={label}
      type="search"
      value={value}
      surface={surface}
      disabled={disabled}
      leftIcon={Search}
      rightAddon={
        hasValue && onClear ? (
          <button
            type="button"
            disabled={disabled}
            onClick={onClear}
            aria-label="Clear search"
            className={cn(
              'absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 transition',
              styles.toggle
            )}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null
      }
      {...rest}
    />
  );
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  surface?: SurfaceMode;
  error?: string;
  hint?: string;
}

export function Textarea({
  label,
  id,
  surface = 'light',
  error,
  hint,
  className = '',
  rows = 3,
  ...rest
}: TextareaProps) {
  const generatedId = useId();
  const areaId = id || generatedId;
  const styles = surfaceClasses(surface);

  return (
    <div className={className}>
      {label && (
        <label htmlFor={areaId} className={cn('mb-1.5 block text-xs font-medium', styles.label)}>
          {label}
        </label>
      )}
      <textarea
        id={areaId}
        rows={rows}
        aria-invalid={Boolean(error)}
        className={cn(
          'w-full rounded-lg border px-3.5 py-2.5 text-sm transition outline-none disabled:cursor-not-allowed disabled:bg-[#EFEFEB] disabled:opacity-60',
          styles.field,
          error && '!border-[#D96B65]'
        )}
        {...rest}
      />
      <FieldFeedback hint={hint} error={error} styles={styles} />
    </div>
  );
}
