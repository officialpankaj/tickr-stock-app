"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import Button, { buttonClass } from "@/components/ui/Button";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
};

const ConfirmDialog = ({ open, onOpenChange, title, description, confirmLabel, onConfirm }: Props) => (
  <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
    <AlertDialog.Portal>
      <AlertDialog.Backdrop className="fixed inset-0 z-40 bg-black/45 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
      <AlertDialog.Popup className="fixed top-1/2 left-1/2 z-50 w-[min(380px,calc(100vw-32px))] -translate-1/2 rounded-[14px] border border-line bg-panel p-4 shadow-[0_24px_60px_-20px_rgba(0,0,0,.7)] transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
        <AlertDialog.Title className="font-tick text-[15px] font-bold tracking-[.04em] uppercase">
          {title}
        </AlertDialog.Title>
        <AlertDialog.Description className="mt-1.5 text-[12.5px] text-mut">{description}</AlertDialog.Description>
        <div className="mt-4 flex justify-end gap-2">
          <AlertDialog.Close className={buttonClass()}>Cancel</AlertDialog.Close>
          <Button variant="danger" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </AlertDialog.Popup>
    </AlertDialog.Portal>
  </AlertDialog.Root>
);
export default ConfirmDialog;
