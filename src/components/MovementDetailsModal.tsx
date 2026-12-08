import { useMemo } from 'react'
import {
  CheckCircle2,
  Clock,
  XCircle,
  X,
  Printer,
  FileSpreadsheet,
} from 'lucide-react'
import { useI18n } from '../i18n/i18n'
import { PrintWaybillPortal, type PrintableWaybillData } from './PrintWaybillPortal'
import { exportMovementToExcel } from '../utils/waybillExport'

export interface TransferItemRecord {
  id: string
  product_id: string
  quantity: number
  unit_price: number
  line_retail_total: number
  source_stock_available: number
  destination_stock_current: number
  product: {
    id: string
    name: string
    sku: string
    barcode: string | null
    current_price: number
    category_id: string | null
    category_name: string | null
  } | null
}

export interface TransferRecord {
  id: string
  reference_number: string | null
  notes: string | null
  status: 'pending' | 'completed' | 'cancelled'
  source_location_id: string
  source_location: {
    id: string
    name: string
    location_type: 'store' | 'warehouse'
  } | null
  destination_location_id: string
  destination_location: {
    id: string
    name: string
    location_type: 'store' | 'warehouse'
  } | null
  total_items_count: number
  total_units_count: number
  total_retail_value: number
  completed_at: string | null
  created_at: string
  updated_at: string
  transfer_items: TransferItemRecord[]
}

export function MovementStatusBadge({ status }: { status: TransferRecord['status'] }) {
  const { tr } = useI18n()
  if (status === 'completed') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3.5 h-3.5" />
        {tr('Завершено', 'Completed')}
      </span>
    )
  }
  if (status === 'cancelled') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
        <XCircle className="w-3.5 h-3.5" />
        {tr('Скасовано', 'Cancelled')}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
      <Clock className="w-3.5 h-3.5" />
      {tr('Очікує', 'Pending')}
    </span>
  )
}

export function MovementDetailsModal({
  transfer,
  onClose,
  onStatusChange,
  isUpdatingStatus,
}: {
  transfer: TransferRecord
  onClose: () => void
  onStatusChange: (status: TransferRecord['status']) => void
  isUpdatingStatus: boolean
}) {
  const { tr, locale } = useI18n()

  const statusLabel = (st: TransferRecord['status']) => {
    if (st === 'completed') return tr('Завершено', 'Completed')
    if (st === 'cancelled') return tr('Скасовано', 'Cancelled')
    return tr('Очікує', 'Pending')
  }

  const printableData: PrintableWaybillData = useMemo(() => {
    return {
      docType: 'movement',
      referenceNumber: transfer.reference_number || transfer.id.slice(0, 8).toUpperCase(),
      date: new Date(transfer.created_at).toLocaleString('uk-UA', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      status: transfer.status,
      statusLabel: statusLabel(transfer.status),
      partyFromLabel: tr('З локації (Джерело):', 'Source Location (From):'),
      partyFromName: transfer.source_location?.name || tr('Невідома локація', 'Unknown Location'),
      partyFromExtra: transfer.source_location?.location_type === 'warehouse'
        ? tr('Склад', 'Warehouse')
        : tr('Магазин', 'Store'),
      partyToLabel: tr('До локації (Призначення):', 'Destination Location (To):'),
      partyToName: transfer.destination_location?.name || tr('Невідома локація', 'Unknown Location'),
      partyToExtra: transfer.destination_location?.location_type === 'warehouse'
        ? tr('Склад', 'Warehouse')
        : tr('Магазин', 'Store'),
      notes: transfer.notes,
      completedAt: transfer.completed_at
        ? new Date(transfer.completed_at).toLocaleString('uk-UA', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })
        : null,
      completedAtLabel: tr('Завершено переміщення:', 'Movement completed:'),
      items: transfer.transfer_items.map((item) => ({
        id: item.id,
        name: item.product?.name || tr('Невідомий товар', 'Unknown Product'),
        category: item.product?.category_name,
        sku: item.product?.sku || '-',
        barcode: item.product?.barcode,
        quantity: item.quantity,
        unitPrice: item.unit_price,
        lineTotal: item.line_retail_total,
      })),
      totalUnits: transfer.total_units_count,
      totalAmount: transfer.total_retail_value,
    }
  }, [transfer, tr])

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-bold text-slate-900">
                  {transfer.reference_number || `${tr('Переміщення', 'Movement')} #${transfer.id.slice(0, 8)}`}
                </h2>
                <MovementStatusBadge status={transfer.status} />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {tr('Створено', 'Created')}{' '}
                {new Date(transfer.created_at).toLocaleString('nl-NL', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
                {transfer.completed_at &&
                  ` • ${tr('Завершено', 'Completed')} ${new Date(transfer.completed_at).toLocaleString('nl-NL', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer shadow-xs"
                title={tr('Друк накладної (A4)', 'Print Waybill (A4)')}
              >
                <Printer className="w-3.5 h-3.5 text-slate-600" />
                <span className="hidden sm:inline">{tr('Друк', 'Print')}</span>
              </button>
              <button
                type="button"
                onClick={() => exportMovementToExcel(transfer, locale)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors cursor-pointer shadow-xs"
                title={tr('Експорт в Excel (.xlsx)', 'Export to Excel (.xlsx)')}
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span className="hidden sm:inline">Excel</span>
              </button>
              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="p-6 overflow-y-auto space-y-6">
            {/* Metadata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200/70">
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">
                  {tr('З локації-джерела', 'From Source Location')}
                </div>
                <div className="text-sm font-semibold text-slate-900 mt-0.5">
                  {transfer.source_location?.name}
                </div>
                <div className="text-xs text-slate-500">
                  {transfer.source_location?.location_type === 'warehouse'
                    ? tr('Склад', 'Warehouse')
                    : tr('Магазин', 'Store')}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">
                  {tr('До локації призначення', 'To Destination Location')}
                </div>
                <div className="text-sm font-semibold text-blue-900 mt-0.5">
                  {transfer.destination_location?.name}
                </div>
                <div className="text-xs text-slate-500">
                  {transfer.destination_location?.location_type === 'warehouse'
                    ? tr('Склад', 'Warehouse')
                    : tr('Магазин', 'Store')}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">
                  {tr('Швидка зміна статусу', 'Quick Status Update')}
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <select
                    value={transfer.status}
                    disabled={isUpdatingStatus}
                    onChange={(e) => onStatusChange(e.target.value as TransferRecord['status'])}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="pending">
                      {tr('Очікує (Залишки не переміщено)', 'Pending (Stock Not Moved)')}
                    </option>
                    <option value="completed">
                      {tr('Завершено (Залишки переміщено)', 'Completed (Stock Moved)')}
                    </option>
                    <option value="cancelled">{tr('Скасовано', 'Cancelled')}</option>
                  </select>
                </div>
              </div>
            </div>

            {transfer.notes && (
              <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/70 text-xs text-slate-700">
                <span className="font-semibold text-slate-900">{tr('Примітки: ', 'Notes: ')}</span>
                {transfer.notes}
              </div>
            )}

            {/* Items Table */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                {tr('Переміщені товари', 'Moved Products')} ({transfer.transfer_items.length})
              </h3>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                      <th className="py-2.5 px-3">{tr('Товар', 'Product')}</th>
                      <th className="py-2.5 px-3">{tr('SKU / Штрихкод', 'SKU / Barcode')}</th>
                      <th className="py-2.5 px-3 text-right">{tr('К-сть', 'Qty Moved')}</th>
                      <th className="py-2.5 px-3 text-right">{tr('Роздрібна ціна', 'Retail Price')}</th>
                      <th className="py-2.5 px-3 text-right">{tr('Сума рядка', 'Line Value')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70">
                    {transfer.transfer_items.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2.5 px-3 font-medium text-slate-900">
                          {item.product?.name || tr('Невідомий товар', 'Unknown Product')}
                          {item.product?.category_name && (
                            <div className="text-[11px] text-slate-400 font-normal">
                              {item.product.category_name}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-slate-500 font-mono">
                          <div>{item.product?.sku}</div>
                          {item.product?.barcode && (
                            <div className="text-[11px] text-slate-400">{item.product.barcode}</div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-slate-900">
                          {item.quantity} {tr('шт.', 'pcs')}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-700">
                          ₴{item.unit_price.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-slate-900">
                          ₴{item.line_retail_total.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
            <div className="text-xs text-slate-500">
              {tr('Усього одиниць:', 'Total Units:')}{' '}
              <span className="font-bold text-slate-800">
                {transfer.total_units_count} {tr('шт.', 'pcs')}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-sm">
                {tr('Загальна роздрібна сума:', 'Total Retail Value:')}{' '}
                <span className="font-bold text-slate-900">₴{transfer.total_retail_value.toFixed(2)}</span>
              </div>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                {tr('Закрити', 'Close')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Clean printable waybill portal rendered to document.body */}
      <PrintWaybillPortal data={printableData} />
    </>
  )
}
