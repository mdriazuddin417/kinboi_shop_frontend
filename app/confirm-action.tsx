"use client";
import { useRef, useState, useId, type ReactNode } from "react";
import { X, PackageCheck, TriangleAlert, LoaderCircle } from "lucide-react";

type Props = {
  children: ReactNode;
  className: string;
  title: string;
  description: ReactNode;
  action: string;
  onAccept: () => Promise<unknown> | void;
  danger?: boolean;
  bn?: boolean;
};
export function ConfirmAction({
  children,
  className,
  title,
  description,
  action,
  onAccept,
  danger,
  bn,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const id = useId();
  const dismiss = () => {
    if (!lock.current) ref.current?.close();
  };
  async function accept() {
    if (lock.current || !ref.current?.open) return;
    lock.current = true;
    setBusy(true);
    try {
      await onAccept();
    } finally {
      lock.current = false;
      setBusy(false);
      dismiss();
    }
  }
  const Icon = danger ? TriangleAlert : PackageCheck;
  return (
    <>
      <button
        className={className}
        type="button"
        aria-haspopup="dialog"
        onClick={() => ref.current?.showModal()}
      >
        {children}
      </button>
      <dialog
        ref={ref}
        className="kbDialog"
        aria-labelledby={id}
        aria-describedby={id + "-info"}
        onCancel={(e) => {
          if (lock.current) e.preventDefault();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) dismiss();
        }}
      >
        <div className="kbContent">
          <div className="kbTop">
            <span className={danger ? "kbGlyph caution" : "kbGlyph"}>
              <Icon size={24} aria-hidden />
            </span>
            <button
              type="button"
              aria-label={bn ? "বন্ধ করুন" : "Close"}
              onClick={dismiss}
              disabled={busy}
            >
              <X size={19} />
            </button>
          </div>
          <h2 id={id}>{title}</h2>
          <div id={id + "-info"} className="kbInfo">
            {description}
          </div>
          <div className="kbActions">
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={dismiss}
            >
              {bn ? "ফিরে যান" : "Go back"}
            </button>
            <button
              type="button"
              className={danger ? "primary kbDanger" : "primary"}
              disabled={busy}
              onClick={accept}
            >
              {busy ? (
                <>
                  <LoaderCircle className="animate-spin" size={16} />
                  {bn ? "অপেক্ষা করুন" : "Saving…"}
                </>
              ) : (
                action
              )}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
