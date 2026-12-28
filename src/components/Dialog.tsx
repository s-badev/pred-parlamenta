import { useRouter } from "@tanstack/react-router";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * Модален прозорец върху <dialog>: фокусът остава вътре, Esc затваря.
 * Затваря се и при всяка смяна на страница, включително с бутона „Назад“.
 */
export function Dialog({
  labelledBy,
  onClose,
  dismissible = true,
  children,
}: {
  labelledBy: string;
  onClose: () => void;
  dismissible?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  const router = useRouter();

  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    if (!dismissible) return;
    return router.subscribe("onBeforeNavigate", () => close.current());
  }, [dismissible, router]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        if (dismissible) onClose();
      }}
      onClose={(event) => {
        // При второ поредно Esc браузърът затваря направо, без onCancel.
        if (dismissible) onClose();
        else event.currentTarget.showModal();
      }}
      onClick={(event) => {
        if (dismissible && event.target === event.currentTarget) onClose();
      }}
    >
      <div className="grid gap-4 p-[clamp(20px,4vw,34px)]">{children}</div>
    </dialog>
  );
}
