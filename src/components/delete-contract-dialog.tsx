'use client';

import { useEffect } from 'react';
import { LoaderCircle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Contract } from '@/lib/api';

type DeleteContractDialogProps = {
  contract: Contract | null;
  deleting: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: () => void;
};

export function DeleteContractDialog({
  contract,
  deleting,
  error,
  onCancel,
  onConfirm,
}: DeleteContractDialogProps) {
  useEffect(() => {
    if (!contract || deleting) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onCancel();
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [contract, deleting, onCancel]);

  if (!contract) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !deleting) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-contract-title"
        aria-describedby="delete-contract-description"
        className="w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
          <Trash2 className="h-5 w-5" />
        </div>
        <h2 id="delete-contract-title" className="mt-4 text-lg font-bold text-slate-900">
          Delete this contract?
        </h2>
        <p id="delete-contract-description" className="mt-2 text-sm leading-6 text-slate-600">
          Delete <span className="font-semibold">{contract.title}</span> for{' '}
          <span className="font-semibold">{contract.recipientName}</span>? This permanently removes
          the contract and its stored signature and identity images.
        </p>
        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel} disabled={deleting} autoFocus>
            Cancel
          </Button>
          <Button
            type="button"
            className="bg-red-600 hover:bg-red-700"
            onClick={onConfirm}
            disabled={deleting}
          >
            {deleting ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            {deleting ? 'Deleting...' : 'Delete contract'}
          </Button>
        </div>
      </div>
    </div>
  );
}
