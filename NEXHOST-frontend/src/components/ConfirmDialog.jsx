import { Trash2 } from 'lucide-react'

// Dialog konfirmasi hapus (sesuai desain "Hapus Backup?")
export default function ConfirmDialog({ title, children, note, confirmLabel, busy, onConfirm, onCancel }) {
  return (
    <div
      className="fixed inset-0 z-[60] bg-black/30 grid place-items-center p-4"
      onKeyDown={(e) => e.key === 'Escape' && onCancel()}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="bg-white border border-orange-400 rounded-lg shadow-xl w-full max-w-[360px] p-5"
      >
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-lg border border-orange-400 text-orange-500 grid place-items-center shadow-sm">
            <Trash2 size={18} />
          </span>
          <h2 id="confirm-title" className="font-bold text-gray-600">{title}</h2>
        </div>

        <div className="mt-4 text-sm text-gray-700 space-y-3">{children}</div>
        {note && <p className="mt-6 text-xs font-bold text-red-500">{note}</p>}

        <div className="mt-6 flex justify-center gap-4">
          <button
            autoFocus
            onClick={onCancel}
            className="px-6 py-1.5 rounded-md bg-gray-300 hover:bg-gray-400 border border-gray-500 text-sm font-bold text-gray-900"
          >
            Batal
          </button>
          <button
            onClick={onConfirm}
            disabled={busy}
            className="px-5 py-1.5 rounded-md bg-[#FF6B6B] hover:bg-[#f45454] border border-red-600 text-sm font-bold text-gray-900 disabled:opacity-60"
          >
            {busy ? 'Menghapus...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}