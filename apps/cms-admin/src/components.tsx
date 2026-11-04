import { useEffect, useRef, type ReactNode } from "react";
import { ApiError, message } from "./api";
export function Notice({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <div className="notice error" role="alert">
      <p>{message(error)}</p>
      {error instanceof ApiError && error.fields.length > 0 ? (
        <ul>
          {error.fields.map((f, i) => (
            <li key={i}>
              {(
                {
                  name: "Ad",
                  email: "E-poçt",
                  password: "Şifrə",
                  siteName: "Quraşdırmanın adı",
                  enabledLocales: "Dillər",
                } as Record<string, string>
              )[f.path] ?? "Məlumat"}
              : dəyəri yoxlayın.
            </li>
          ))}
        </ul>
      ) : null}
      {error instanceof ApiError && error.requestId ? (
        <small>Sorğu: {error.requestId}</small>
      ) : null}
    </div>
  );
}
export function Confirm({
  title,
  children,
  onCancel,
  onConfirm,
  busy = false,
}: {
  title: string;
  children: ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) {
      if (dialog.showModal) dialog.showModal();
      else dialog.setAttribute("open", "");
    }
    return () => dialog?.close?.();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
      aria-labelledby="confirm-title"
    >
      <h2 id="confirm-title">{title}</h2>
      <p>{children}</p>
      <div className="actions">
        <button autoFocus disabled={busy} onClick={onCancel}>
          Geri qayıt
        </button>
        <button className="primary" disabled={busy} onClick={onConfirm}>
          {busy ? "Gözləyin…" : "Təsdiqlə"}
        </button>
      </div>
    </dialog>
  );
}
export function Loading() {
  return (
    <p className="loading" role="status">
      Məlumat yüklənir…
    </p>
  );
}
export function Heading({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
      </div>
      {children}
    </header>
  );
}
