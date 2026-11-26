import { ExternalLink } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useI18n } from '../i18n/i18n'

interface FiscalReceiptData {
  fiscalization_status?: string | null
  fiscal_code?: string | null
  fiscal_receipt_url?: string | null
  fiscal_error?: string | null
  refund_fiscalization_status?: string | null
  refund_fiscal_error?: string | null
}

interface FiscalReceiptSectionProps {
  sale: FiscalReceiptData
  canRetryFiscal: boolean
  onRetryFiscalization: (type: 'sell' | 'refund') => void
}

export function FiscalReceiptSection({
  sale,
  canRetryFiscal,
  onRetryFiscalization,
}: FiscalReceiptSectionProps) {
  const { tr } = useI18n()

  if (!sale.fiscalization_status || sale.fiscalization_status === 'skipped') {
    return null
  }

  const safeReceiptUrl =
    sale.fiscal_receipt_url && sale.fiscal_receipt_url.startsWith('https://')
      ? sale.fiscal_receipt_url
      : null

  return (
    <div className="p-3 bg-white border border-slate-200 rounded-2xl space-y-2 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-slate-700">{tr('Статус ПРРО (Checkbox):', 'PRRO Status (Checkbox):')}</span>
        <span
          className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
            sale.fiscalization_status === 'fiscalized'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : sale.fiscalization_status === 'pending'
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : 'bg-red-50 text-red-700 border-red-200'
          }`}
        >
          {sale.fiscalization_status}
        </span>
      </div>

      {sale.fiscal_error && (
        <div className="text-[11px] text-red-600 bg-red-50 p-2 rounded-lg flex items-center justify-between gap-2">
          <span>{sale.fiscal_error}</span>
          {canRetryFiscal && (
            <button
              type="button"
              onClick={() => onRetryFiscalization('sell')}
              className="px-2 py-1 bg-red-600 text-white rounded font-semibold shrink-0 cursor-pointer"
            >
              {tr('Повторити', 'Retry')}
            </button>
          )}
        </div>
      )}

      {sale.refund_fiscalization_status === 'failed' && sale.refund_fiscal_error && (
        <div className="text-[11px] text-red-600 bg-red-50 p-2 rounded-lg flex items-center justify-between gap-2">
          <span>{tr('Повернення ПРРО:', 'PRRO Return:')} {sale.refund_fiscal_error}</span>
          {canRetryFiscal && (
            <button
              type="button"
              onClick={() => onRetryFiscalization('refund')}
              className="px-2 py-1 bg-red-600 text-white rounded font-semibold shrink-0 cursor-pointer"
            >
              {tr('Повторити повернення', 'Retry Return')}
            </button>
          )}
        </div>
      )}

      {safeReceiptUrl && (
        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="space-y-1">
            <div className="text-[11px] text-slate-500 font-mono">
              {tr('Фіскальний код:', 'Fiscal Code:')} {sale.fiscal_code}
            </div>
            <a
              href={safeReceiptUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold"
            >
              <span>{tr('Відкрити чек Checkbox', 'Open Checkbox Receipt')}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="p-1.5 bg-white border border-slate-200 rounded-lg">
            <QRCodeSVG value={safeReceiptUrl} size={64} />
          </div>
        </div>
      )}
    </div>
  )
}
