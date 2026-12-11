import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ExternalLink,
  Info,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { cn } from "@/utils/cn";
import { gradientFor, hostOf, initials } from "@/lib/utils";
import { findBrandMark } from "@/components/BrandIcons";

/* --------------------------------- Buttons -------------------------------- */
type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "soft" | "glass";
type ButtonSize = "xs" | "sm" | "md" | "lg" | "icon";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "text-white border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_10px_26px_-10px_color-mix(in_srgb,var(--accent)_75%,transparent)] hover:brightness-110 active:scale-[0.98]",
  secondary:
    "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] shadow-[var(--specular)] hover:border-[var(--border-strong)] hover:bg-[var(--field-hover)] active:scale-[0.98]",
  glass:
    "glass-pill text-[var(--text)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] active:scale-[0.98]",
  ghost:
    "border border-transparent text-[var(--soft)] hover:text-[var(--text)] hover:bg-[var(--field)] active:scale-[0.98]",
  danger: "btn-danger active:scale-[0.98]",
  soft: "accent-soft hover:brightness-105 active:scale-[0.98]",
};

const buttonSizes: Record<ButtonSize, string> = {
  xs: "h-7 px-2.5 text-[11px] gap-1.5 rounded-lg",
  sm: "h-8 px-3 text-xs gap-1.5 rounded-xl",
  md: "h-9 px-3.5 text-[13px] gap-2 rounded-xl",
  lg: "h-11 px-5 text-sm gap-2 rounded-2xl",
  icon: "h-9 w-9 justify-center rounded-xl",
};

export function Button({
  variant = "secondary",
  size = "md",
  className,
  style,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      className={cn(
        "inline-flex select-none items-center justify-center whitespace-nowrap font-medium transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-45",
        buttonVariants[variant],
        buttonSizes[size],
        className
      )}
      style={
        variant === "primary"
          ? {
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--accent) 92%, #fff) 0%, var(--accent) 100%)",
              ...style,
            }
          : style
      }
      {...props}
    >
      {children}
    </button>
  );
}

export function IconButton({
  label,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[var(--soft)] transition-all duration-200 hover:bg-[var(--field-hover)] hover:text-[var(--text)] active:scale-95 disabled:opacity-40",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/* --------------------------------- Inputs --------------------------------- */
export function Field({
  label,
  hint,
  error,
  className,
  inputClassName,
  children,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  hint?: string;
  error?: string;
  inputClassName?: string;
}) {
  const id = useId();
  return (
    <label htmlFor={id} className={cn("block space-y-1.5", className)}>
      {label && <span className="block text-xs font-medium text-[var(--soft)]">{label}</span>}
      {children ?? (
        <input
          id={id}
          className={cn(
            "h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 text-[13px] text-[var(--text)] outline-none transition placeholder:text-[var(--muted)] focus:border-[color-mix(in_srgb,var(--accent)_65%,transparent)] focus:bg-[var(--field-hover)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--accent)_18%,transparent)]",
            error && "border-[var(--danger-border)]",
            inputClassName
          )}
          {...props}
        />
      )}
      {error ? (
        <span className="block text-[11px] font-medium text-[var(--danger-ink)]">{error}</span>
      ) : hint ? (
        <span className="block text-[11px] text-[var(--muted)]">{hint}</span>
      ) : null}
    </label>
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2.5 text-[13px] leading-relaxed text-[var(--text)] outline-none transition placeholder:text-[var(--muted)] focus:border-[color-mix(in_srgb,var(--accent)_65%,transparent)] focus:bg-[var(--field-hover)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--accent)_18%,transparent)]",
        className
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        className={cn(
          "h-9 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--field)] pl-3 pr-8 text-[13px] text-[var(--text)] outline-none transition focus:border-[color-mix(in_srgb,var(--accent)_65%,transparent)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--accent)_18%,transparent)] [&>option]:bg-[var(--surface-solid)] [&>option]:text-[var(--text)]",
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  compact = false,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3", compact ? "py-1" : "py-2")}>
      <div className="min-w-0">
        <p className="text-[13px] font-medium leading-snug text-[var(--text)]">{label}</p>
        {description && (
          <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--muted)]">{description}</p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-[22px] w-[40px] shrink-0 rounded-full border transition-colors duration-250",
          checked ? "border-transparent" : "border-[var(--border-strong)] bg-[var(--field-hover)]"
        )}
        style={checked ? { background: "var(--accent)" } : undefined}
      >
        <motion.span
          layout
          transition={{ type: "spring", stiffness: 520, damping: 32 }}
          className={cn(
            "absolute top-[2px] block h-4 w-4 rounded-full bg-white shadow-sm",
            checked ? "left-[20px]" : "left-[2px]"
          )}
        />
      </button>
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  className,
  size = "md",
}: {
  value: T;
  options: { value: T; label?: string; icon?: ReactNode }[];
  onChange: (value: T) => void;
  className?: string;
  size?: "sm" | "md";
}) {
  const groupId = useId();
  return (
    <div
      className={cn(
        "inline-flex items-center gap-0.5 rounded-xl border border-[var(--border)] bg-[var(--field)] p-1",
        className
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={cn(
              "relative inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-medium transition-colors",
              size === "sm" ? "h-7 px-2.5 text-[11px]" : "h-8 px-3 text-xs",
              active ? "text-white" : "text-[var(--soft)] hover:text-[var(--text)]"
            )}
          >
            {active && (
              <motion.span
                layoutId={`segmented-${groupId}`}
                className="absolute inset-0 rounded-lg shadow-sm"
                style={{ background: "var(--accent)" }}
                transition={{ type: "spring", stiffness: 500, damping: 36 }}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {option.icon}
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  suffix = "",
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  suffix?: string;
}) {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[var(--soft)]">{label}</span>
        <span className="font-mono-tabular rounded-md bg-[var(--field)] px-1.5 py-0.5 text-[10px] text-[var(--muted)]">
          {value}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(event) => onChange(Number(event.target.value))}
        className="nebula-slider w-full"
        style={{
          background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${pct}%, color-mix(in srgb, var(--text) 16%, transparent) ${pct}%, color-mix(in srgb, var(--text) 16%, transparent) 100%)`,
        }}
      />
    </div>
  );
}

/* --------------------------------- Overlays -------------------------------- */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => {
      const focusable = panelRef.current?.querySelector<HTMLElement>(
        "input, textarea, select, button:not([data-close])"
      );
      focusable?.focus();
    }, 60);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
      window.clearTimeout(focusTimer);
    };
  }, [open, onClose]);

  const widths = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" };

  const content = (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6">
          <motion.button
            type="button"
            aria-label="Close dialog"
            className="absolute inset-0 bg-[#040711]/62 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 440, damping: 34 }}
            className={cn(
              "glass-popover relative z-10 max-h-[90dvh] w-full overflow-y-auto rounded-t-[28px] p-5 sm:rounded-[26px] sm:p-6 thin-scroll",
              widths[size]
            )}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border-strong)] sm:hidden" />
            <div className="mb-5 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-base font-semibold tracking-tight text-[var(--text)] sm:text-lg">
                  {title}
                </h2>
                {description && (
                  <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">{description}</p>
                )}
              </div>
              <button
                type="button"
                data-close
                onClick={onClose}
                aria-label="Close"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[var(--muted)] transition hover:bg-[var(--field-hover)] hover:text-[var(--text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {children}
            {footer && (
              <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (typeof document === "undefined") return content;
  return createPortal(content, document.body);
}

/* -------------------------------- Feedback -------------------------------- */
export function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: {
    id: string;
    message: string;
    tone: "success" | "error" | "info";
    action?: { label: string; run: () => void };
  }[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div className="pointer-events-none fixed bottom-20 left-1/2 z-[95] flex w-[min(92vw,380px)] -translate-x-1/2 flex-col gap-2 lg:bottom-[72px] lg:left-auto lg:right-5 lg:translate-x-0">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 460, damping: 32 }}
            className="glass-popover pointer-events-auto flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5"
          >
            <span
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
                toast.tone === "error"
                  ? "bg-[var(--danger-bg)] text-[var(--danger-ink)]"
                  : toast.tone === "info"
                    ? "bg-[var(--field-hover)] text-[var(--soft)]"
                    : "bg-[var(--success-bg)] text-[var(--success-ink)]"
              )}
            >
              {toast.tone === "error" ? (
                <AlertCircle className="h-3.5 w-3.5" />
              ) : toast.tone === "info" ? (
                <Info className="h-3.5 w-3.5" />
              ) : (
                <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
              )}
            </span>
            <p className="flex-1 text-xs font-medium leading-snug text-[var(--text)]">
              {toast.message}
            </p>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  toast.action?.run();
                  onDismiss(toast.id);
                }}
                className="shrink-0 rounded-lg px-2 py-1 text-[11px] font-semibold text-[var(--accent-ink)] transition hover:bg-[var(--field-hover)]"
              >
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss"
              className="shrink-0 rounded-md p-0.5 text-[var(--muted)] transition hover:text-[var(--text)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------- Small parts ------------------------------ */
export function SectionHeading({
  title,
  subtitle,
  icon,
  action,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3.5 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        {icon && (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--field)] text-[var(--accent-ink)]">
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <h2 className="truncate text-[13.5px] font-semibold tracking-[-0.008em] text-[var(--text)]">
            {title}
          </h2>
          {subtitle && (
            <p className="truncate text-[11px] text-[var(--muted)]">{subtitle}</p>
          )}
        </div>
      </div>
      {action}
    </div>
  );
}

export function LearnMore({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-ink)] transition hover:opacity-80"
    >
      {children}
      <ExternalLink className="h-3 w-3" />
    </a>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  compact,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--field)]/40 text-center",
        compact ? "gap-1.5 px-4 py-6" : "gap-2.5 px-6 py-11"
      )}
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]">
        {icon}
      </span>
      <p className="text-[13px] font-semibold text-[var(--text)]">{title}</p>
      {description && (
        <p className="max-w-[36ch] text-xs leading-relaxed text-[var(--muted)]">{description}</p>
      )}
      {action && <div className="mt-1.5">{action}</div>}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("h-3.5 w-3.5 animate-spin", className)} />;
}

export function IconTile({
  title,
  url,
  size = 36,
  className,
  emoji,
  gradientOverride,
}: {
  title: string;
  url?: string;
  size?: number;
  className?: string;
  emoji?: string;
  gradientOverride?: string;
}) {
  const [failed, setFailed] = useState(false);
  const gradient = gradientOverride ?? gradientFor(title);
  const brand = !emoji ? findBrandMark(url) : null;
  const radius = Math.max(10, Math.round(size * 0.28));

  if (emoji) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center border border-white/15 shadow-sm",
          className
        )}
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          background: gradient,
          fontSize: Math.round(size * 0.46),
        }}
      >
        {emoji}
      </span>
    );
  }

  if (brand) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center overflow-hidden border border-black/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_6px_16px_-6px_rgba(0,0,0,0.45)]",
          className
        )}
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          background: brand.bg,
        }}
      >
        {brand.render(Math.round(size * 0.6))}
      </span>
    );
  }

  if (!url || failed) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center border border-white/15 font-semibold tracking-tight text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_6px_16px_-6px_rgba(0,0,0,0.4)]",
          className
        )}
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          background: gradient,
          fontSize: Math.max(10, Math.round(size * 0.32)),
        }}
      >
        {initials(title) || "•"}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden border border-black/10 bg-white/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_6px_16px_-6px_rgba(0,0,0,0.38)]",
        className
      )}
      style={{ width: size, height: size, borderRadius: radius }}
    >
      <img
        src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostOf(url))}&sz=64`}
        alt=""
        width={Math.round(size * 0.56)}
        height={Math.round(size * 0.56)}
        loading="lazy"
        onError={() => setFailed(true)}
        className="rounded-sm"
      />
    </span>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  className,
  autoFocus,
  onKeyDown,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
  onKeyDown?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  ariaLabel?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
      <input
        value={value}
        autoFocus={autoFocus}
        aria-label={ariaLabel ?? placeholder}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--field)] pl-9 pr-8 text-[13px] text-[var(--text)] outline-none transition placeholder:text-[var(--muted)] focus:border-[color-mix(in_srgb,var(--accent)_65%,transparent)] focus:bg-[var(--field-hover)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--accent)_18%,transparent)]"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear filter"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--muted)] transition hover:text-[var(--text)]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
