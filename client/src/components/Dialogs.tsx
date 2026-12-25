/**
 * In-app dialogs: a password prompt, a yes/no confirm, a notice and an info
 * dialog with custom content (Help & about).
 *
 * The desktop shell's webviews (WKWebView and WebKitGTK) do not implement
 * window.alert, window.confirm or window.prompt, so those calls silently do
 * nothing there. Every dialog in the app goes through this host instead.
 *
 * Usage: await confirmDialog({ ... }), await promptPassword({ ... }),
 * await messageDialog({ ... }), await infoDialog({ ... }).
 * Mount <DialogHost /> once, near the app root.
 */

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { AlertTriangle, Eye, EyeOff, Info, KeyRound, Loader2 } from "lucide-react";

type PasswordRequest = {
  kind: "password";
  title: string;
  body?: string;
  hint?: string;
  confirmLabel: string;
  verify: (password: string) => Promise<boolean>;
  resolve: (password: string | null) => void;
  reject: (err: unknown) => void;
};

type ConfirmRequest = {
  kind: "confirm";
  title: string;
  body?: string;
  confirmLabel: string;
  cancelLabel: string;
  danger: boolean;
  resolve: (ok: boolean) => void;
};

type MessageRequest = {
  kind: "message";
  title: string;
  body?: string;
  resolve: () => void;
};

/** A dialog with arbitrary content and one Done button. */
type CustomRequest = {
  kind: "custom";
  title: string;
  body?: string;
  content: ReactNode;
  confirmLabel: string;
  wide: boolean;
  resolve: () => void;
};

type DialogRequest = PasswordRequest | ConfirmRequest | MessageRequest | CustomRequest;
type ActiveDialog = { request: DialogRequest; id: number };

let active: ActiveDialog | null = null;
let nextId = 0;
const queue: ActiveDialog[] = [];
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = () => active;

/** One dialog at a time; later requests wait in line. */
function showNext() {
  if (active || queue.length === 0) return;
  active = queue.shift()!;
  emit();
}

function settle(result?: unknown, error?: unknown) {
  const current = active;
  active = null;
  if (current) {
    const { request } = current;
    switch (request.kind) {
      case "password":
        if (error) request.reject(error);
        else request.resolve((result as string | null) ?? null);
        break;
      case "confirm":
        request.resolve(result === true);
        break;
      case "message":
        request.resolve();
        break;
      case "custom":
        request.resolve();
        break;
    }
  }
  showNext();
  emit();
}

export function confirmDialog(options: {
  title: string;
  body?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Styles the confirm button as destructive. */
  danger?: boolean;
}): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    queue.push({
      id: ++nextId,
      request: {
        kind: "confirm",
        title: options.title,
        body: options.body,
        confirmLabel: options.confirmLabel ?? "Confirm",
        cancelLabel: options.cancelLabel ?? "Cancel",
        danger: options.danger ?? false,
        resolve,
      },
    });
    showNext();
  });
}

export function messageDialog(options: { title: string; body?: string }): Promise<void> {
  return new Promise<void>((resolve) => {
    queue.push({
      id: ++nextId,
      request: { kind: "message", title: options.title, body: options.body, resolve },
    });
    showNext();
  });
}

/** Shows a dialog with arbitrary content and a single button (default "Done"). */
export function infoDialog(options: {
  title: string;
  content: ReactNode;
  confirmLabel?: string;
  /** A slightly wider dialog, for content with sections. */
  wide?: boolean;
}): Promise<void> {
  return new Promise<void>((resolve) => {
    queue.push({
      id: ++nextId,
      request: {
        kind: "custom",
        title: options.title,
        content: options.content,
        confirmLabel: options.confirmLabel ?? "Done",
        wide: options.wide ?? false,
        resolve,
      },
    });
    showNext();
  });
}

/**
 * Asks for a password and keeps the dialog open until `verify` accepts it.
 * Resolves with the accepted password, or null when the user cancels.
 */
export function promptPassword(options: {
  title: string;
  body?: string;
  hint?: string;
  confirmLabel?: string;
  verify: (password: string) => Promise<boolean>;
}): Promise<string | null> {
  return new Promise<string | null>((resolve, reject) => {
    queue.push({
      id: ++nextId,
      request: {
        kind: "password",
        title: options.title,
        body: options.body,
        hint: options.hint,
        confirmLabel: options.confirmLabel ?? "Unlock",
        verify: options.verify,
        resolve,
        reject,
      },
    });
    showNext();
  });
}

export function DialogHost() {
  const current = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  if (!current) return null;
  return <DialogFrame key={current.id} request={current.request} />;
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

function DialogFrame({ request }: { request: DialogRequest }) {
  const dialogRef = useRef<HTMLDivElement>(null);
  // React's generated ids contain colons. Keep to letters and digits so the
  // ids also work inside CSS selectors.
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const titleId = `dialog-title-${uid}`;
  const bodyId = `dialog-body-${uid}`;
  const noteId = `dialog-note-${uid}`;
  const inputId = `dialog-input-${uid}`;
  const labelId = `dialog-label-${uid}`;
  const isPassword = request.kind === "password";
  const busy = useRef(false);
  const closed = useRef(false);

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(false);
  const [wrongPassword, setWrongPassword] = useState(false);

  // This dialog settles exactly once, even if a password check finishes after
  // the dialog was closed; otherwise it would answer the next dialog in line.
  const close = (result?: unknown, error?: unknown) => {
    if (closed.current) return;
    closed.current = true;
    settle(result, error);
  };

  const cancel = () => {
    if (!busy.current) close(isPassword ? null : false);
  };

  // Move focus into the dialog, keep it there, and put it back on close.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    // The app behind the overlay must not be reachable by keyboard or screen readers.
    const shell = document.querySelector<HTMLElement>(".app-shell");
    if (shell) {
      shell.setAttribute("inert", "");
      shell.setAttribute("aria-hidden", "true");
    }
    dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        cancel();
        return;
      }
      if (e.key !== "Tab") return;
      const dialog = dialogRef.current;
      const focusable = dialog?.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (!dialog || !focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (!dialog.contains(active)) {
        // Focus slipped outside (for example when the field was disabled): pull it back.
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (shell) {
        shell.removeAttribute("inert");
        shell.removeAttribute("aria-hidden");
      }
      previouslyFocused?.focus?.();
    };
  }, [isPassword]);

  // The password field is disabled while a password is being checked, which
  // moves focus to the page body. Put it back once the check has finished.
  useEffect(() => {
    if (!checking) dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, [checking, wrongPassword]);

  const submitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (request.kind !== "password" || !password || busy.current) return;
    busy.current = true;
    setChecking(true);
    try {
      const ok = await request.verify(password);
      if (ok) {
        close(password);
      } else {
        setWrongPassword(true);
        setPassword("");
      }
    } catch (err) {
      // Not a wrong password after all: let the caller report it.
      close(undefined, err);
    } finally {
      busy.current = false;
      setChecking(false);
    }
  };

  const cancelButton = (
    <button
      type="button"
      onClick={cancel}
      disabled={checking}
      className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
    >
      {request.kind === "confirm" ? request.cancelLabel : "Cancel"}
    </button>
  );

  const isInfo = request.kind === "custom";
  const iconTone =
    request.kind === "password" || isInfo
      ? "bg-indigo-100 text-indigo-600"
      : request.kind === "confirm" && request.danger
        ? "bg-red-100 text-red-600"
        : "bg-amber-100 text-amber-600";

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/50"
        aria-hidden="true"
        onPointerDown={cancel}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={request.body ? bodyId : undefined}
        className={`relative w-full ${isInfo && request.wide ? "max-w-lg" : "max-w-md"} bg-white rounded-2xl border border-slate-200 shadow-2xl p-6`}
      >
        <div className="flex items-start gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconTone}`}>
            {request.kind === "password" ? (
              <KeyRound className="w-5 h-5" />
            ) : isInfo ? (
              <Info className="w-5 h-5" />
            ) : (
              <AlertTriangle className="w-5 h-5" />
            )}
          </div>
          <h2 id={titleId} className="text-base font-semibold text-slate-900 leading-snug pt-2">
            {request.title}
          </h2>
        </div>

        {request.body && (
          <p id={bodyId} className="mt-3 text-sm text-slate-600 leading-relaxed">
            {request.body}
          </p>
        )}

        {isInfo && (
          <div className="mt-4 max-h-[65vh] overflow-y-auto pr-1 text-sm leading-relaxed text-slate-600">
            {request.content}
          </div>
        )}

        {request.kind === "password" && (
          <form onSubmit={submitPassword} className="mt-4">
            <label id={labelId} htmlFor={inputId} className="block text-xs font-medium text-slate-700 mb-1">
              Password
            </label>
            <div className="relative">
              <input
                id={inputId}
                aria-labelledby={labelId}
                data-autofocus
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (wrongPassword) setWrongPassword(false);
                }}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                disabled={checking}
                aria-invalid={wrongPassword}
                aria-describedby={wrongPassword ? noteId : request.hint ? noteId : undefined}
                className={`w-full h-10 pr-10 pl-3 rounded-lg border text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  wrongPassword ? "border-red-400" : "border-slate-300"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                disabled={checking}
                title={showPassword ? "Hide password" : "Show password"}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-1 top-1 h-8 w-8 flex items-center justify-center rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div id={noteId} aria-live="polite" className="mt-2 min-h-[1.25rem]">
              {wrongPassword ? (
                <p className="text-xs text-red-600">That password did not work. Try again.</p>
              ) : request.hint ? (
                <p className="text-xs text-slate-500">{request.hint}</p>
              ) : null}
            </div>

            <div className="mt-4 flex justify-end gap-2">
              {cancelButton}
              <button
                type="submit"
                disabled={!password || checking}
                className="flex items-center justify-center gap-2 min-w-[6rem] px-4 py-2 rounded-lg bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed"
              >
                {checking && <Loader2 className="w-4 h-4 animate-spin" />}
                {request.confirmLabel}
              </button>
            </div>
          </form>
        )}

        {request.kind !== "password" && (
          <div className="mt-5 flex justify-end gap-2">
            {request.kind === "confirm" && (
              <button
                type="button"
                data-autofocus={request.danger ? true : undefined}
                onClick={() => close(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {request.cancelLabel}
              </button>
            )}
            <button
              type="button"
              data-autofocus={request.kind === "confirm" && request.danger ? undefined : true}
              onClick={() => close(request.kind === "confirm")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold text-white ${
                request.kind === "confirm" && request.danger
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-indigo-600 hover:bg-indigo-700"
              }`}
            >
              {request.kind === "confirm" ? request.confirmLabel : isInfo ? request.confirmLabel : "OK"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
