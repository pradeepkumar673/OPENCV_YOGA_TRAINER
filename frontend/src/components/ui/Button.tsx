import { useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2, type LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';
import { fireSakugaEffect } from './sakugaFXBridge.js';

export type ButtonVariant =
  'primary' | 'secondary' | 'outline' | 'outline-light' | 'text' | 'text-light' | 'destructive';

export type ButtonSize = 'sm' | 'md' | 'lg';
export type SurfaceMode = 'dark' | 'light';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'border-[#B9A16A]/70 bg-[#183629] text-[#FAF7EF] hover:bg-[#224A39] hover:border-[#B9A16A]',
  secondary:
    'border-[#B9A16A] bg-[#B9A16A] text-[#10271D] hover:bg-[#cbb37c] hover:border-[#cbb37c]',
  outline:
    'border-[#B9A16A]/45 bg-transparent text-[#FAF7EF] hover:bg-[#183629] hover:border-[#B9A16A]',
  'outline-light':
    'border-[#242923]/20 bg-[#FAF7EF] text-[#242923] hover:bg-[#F3EBD8] hover:border-[#183629]',
  text: 'border-transparent bg-transparent text-[#B9A16A] hover:bg-[#183629]/70 hover:text-[#FAF7EF]',
  'text-light':
    'border-transparent bg-transparent text-[#183629] hover:bg-[#183629]/10 hover:text-[#10271D]',
  destructive:
    'border-[#C96D61] bg-[#C96D61] text-[#FAF7EF] hover:bg-[#b85c50] hover:border-[#b85c50]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-8 px-3.5 py-1.5 text-xs gap-1.5',
  md: 'min-h-10 px-5 py-2 text-sm gap-2',
  lg: 'min-h-12 px-7 py-3 text-sm gap-2',
};

const ICON_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
};

function resolveVariantKey(variant: ButtonVariant, surface: SurfaceMode): ButtonVariant {
  if (surface === 'light') {
    if (variant === 'outline') return 'outline-light';
    if (variant === 'text') return 'text-light';
  }
  return variant;
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  surface?: SurfaceMode;
  loading?: boolean;
  disableFx?: boolean;
  leftIcon?: LucideIcon;
  rightIcon?: LucideIcon;
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  surface = 'light',
  type = 'button',
  loading = false,
  disabled = false,
  disableFx = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  className = '',
  onClick,
  onPointerDown,
  ...rest
}: ButtonProps) {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const isDisabled = disabled || loading;
  const resolved = resolveVariantKey(variant, surface);

  return (
    <button
      ref={btnRef}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      data-sakuga-variant={variant}
      data-sakuga-handled="true"
      onPointerDown={(e) => {
        if (!isDisabled && !disableFx) {
          fireSakugaEffect(btnRef.current, 'press');
        }
        onPointerDown?.(e);
      }}
      onClick={(e) => {
        if (!isDisabled && !disableFx) {
          fireSakugaEffect(btnRef.current, variant);
        }
        onClick?.(e);
      }}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center rounded-md border font-medium tracking-wide transition duration-150 active:translate-y-px focus-visible:ring-2 focus-visible:ring-[#B9A16A] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45',
        VARIANT_CLASSES[resolved],
        SIZE_CLASSES[size],
        className
      )}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        LeftIcon && <LeftIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <span>{children}</span>
      {!loading && RightIcon && <RightIcon className="h-4 w-4 shrink-0" aria-hidden="true" />}
    </button>
  );
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  surface?: SurfaceMode;
  loading?: boolean;
  disableFx?: boolean;
}

export function IconButton({
  icon: Icon,
  label,
  variant = 'outline',
  size = 'md',
  surface = 'light',
  type = 'button',
  loading = false,
  disabled = false,
  disableFx = false,
  className = '',
  onClick,
  onPointerDown,
  ...rest
}: IconButtonProps) {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const isDisabled = disabled || loading;
  const resolved = resolveVariantKey(variant, surface);

  return (
    <button
      ref={btnRef}
      type={type}
      disabled={isDisabled}
      aria-label={label}
      title={label}
      aria-busy={loading || undefined}
      data-sakuga-variant={variant}
      data-sakuga-handled="true"
      onPointerDown={(e) => {
        if (!isDisabled && !disableFx) {
          fireSakugaEffect(btnRef.current, 'press');
        }
        onPointerDown?.(e);
      }}
      onClick={(e) => {
        if (!isDisabled && !disableFx) {
          fireSakugaEffect(btnRef.current, variant);
        }
        onClick?.(e);
      }}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center rounded-md border transition duration-150 active:translate-y-px focus-visible:ring-2 focus-visible:ring-[#B9A16A] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45',
        VARIANT_CLASSES[resolved],
        ICON_SIZE_CLASSES[size],
        className
      )}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <Icon className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
