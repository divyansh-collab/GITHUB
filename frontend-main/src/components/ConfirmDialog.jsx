import { useEffect, useId, useRef } from "react";

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  busy = false,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
    } else if (!open && dialog.open) {
      if (typeof dialog.close === "function") {
        dialog.close("cancel");
      } else {
        dialog.removeAttribute("open");
      }
    }
  }, [open]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    const value = dialog?.returnValue || "";
    if (dialog) {
      dialog.returnValue = "";
    }
    if (value === "confirm") {
      onConfirm?.();
    } else {
      onCancel?.();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby={titleId}
      onClose={handleClose}
    >
      <h1 id={titleId} style={{ fontSize: "1.15rem", marginBottom: "0.5rem" }}>
        {title}
      </h1>
      <p className="muted" style={{ fontSize: "0.9rem" }}>
        {message}
      </p>
      <form method="dialog" className="dialog-actions">
        <button type="submit" value="cancel" className="btn" autoFocus disabled={busy}>
          {cancelLabel}
        </button>
        <button type="submit" value="confirm" className="btn btn-danger" disabled={busy}>
          {busy ? "Working..." : confirmLabel}
        </button>
      </form>
    </dialog>
  );
}
