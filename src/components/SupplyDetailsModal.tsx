import { useMemo } from 'react'
import {
  CheckCircle2,
  Clock,
  XCircle,
  X,
  Edit3,
  FileText,
  Printer,
  FileSpreadsheet,
} from 'lucide-react'
import { useI18n } from '../i18n/i18n'
import { PrintWaybillPortal, type PrintableWaybillData } from './PrintWaybillPortal'
import { exportSupplyToExcel } from '../utils/waybillExport'

export interface SupplyItemRecord {
  id: string
  product_id: string
  quantity: number
  cost_price: number
  selling_price: number
  line_cost_total: number
  line_selling_total: number
  product: {
    id: string
    name: string
    sku: string
    barcode?: string
    current_price: number
    category_id?: string
    category_name?: string
  } | null
}

export interface SupplyRecord {
  id: string
  reference_number?: string | null
  notes?: string | null
  status: 'pending' | 'received' | 'cancelled'
  supplier_id: string
  supplier: {
    id: string
    name: string
    phone?: string | null
  } | null
  location_id: string
  location: {
    id: string
    name: string
    location_type?: string
  } | null
  total_items_count: number
  total_units_count: number
  total_cost: number
  total_selling_value: number
  received_at?: string | null
  created_at: string
  updated_at: string
  supply_items: SupplyItemRecord[]
}

export function SupplyStatusBadge({ status }: { status: 'pending' | 'received' | 'cancelled' }) {
  const { tr } = useI18n()
  if (status === 'received') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3.5 h-3.5" />
        {tr('Отримано (На складі)', 'Received (In Stock)')}
      </span>
    )
  }
  if (status === 'cancelled') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200">
        <XCircle className="w-3.5 h-3.5" />
        {tr('Скасовано', 'Cancelled')}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
      <Clock className="w-3.5 h-3.5" />
      {tr('Очікує', 'Pending')}
    </span>
  )
}

export function SupplyDetailsModal({
  supply,
  onClose,
  onStatusChange,
  onEdit,
  isStatusUpdating,
}: {
  supply: SupplyRecord
  onClose: () => void
  onStatusChange: (supplyId: string, status: 'pending' | 'received' | 'cancelled') => void
  onEdit: (supply: SupplyRecord) => void
  isStatusUpdating: boolean
}) {
  const { tr, locale } = useI18n()
  const expectedProfit = supply.total_selling_value - supply.total_cost

  const statusLabel = (st: 'pending' | 'received' | 'cancelled') => {
    if (st === 'received') return tr('Отримано', 'Received')
    if (st === 'cancelled') return tr('Скасовано', 'Cancelled')
    return tr('Очікує', 'Pending')
  }

  const printableData: PrintableWaybillData = useMemo(() => {
    return {
      docType: 'supply',
      referenceNumber: supply.reference_number || supply.id.slice(0, 8).toUpperCase(),
      date: new Date(supply.created_at).toLocaleString('uk-UA', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      status: supply.status,
      statusLabel: statusLabel(supply.status),
      partyFromLabel: tr('Постачальник (Відправник):', 'Supplier (Sender):'),
      partyFromName: supply.supplier?.name || tr('Невідомий постачальник', 'Unknown Supplier'),
      partyFromExtra: supply.supplier?.phone ? `${tr('Тел:', 'Phone:')} ${supply.supplier.phone}` : null,
      partyToLabel: tr('Локація призначення (Одержувач):', 'Destination Location (Receiver):'),
      partyToName: supply.location?.name || tr('Невідома локація', 'Unknown Location'),
      notes: supply.notes,
      completedAt: supply.received_at
        ? new Date(supply.received_at).toLocaleString('uk-UA', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })
        : null,
      completedAtLabel: tr('Отримано на склад:', 'Received into stock:'),
      items: supply.supply_items.map((item) => ({
        id: item.id,
        name: item.product?.name || tr('Невідомий товар', 'Unknown Product'),
        category: item.product?.category_name,
        sku: item.product?.sku || '-',
        barcode: item.product?.barcode,
        quantity: item.quantity,
        unitPrice: item.cost_price,
        lineTotal: item.line_cost_total,
      })),
      totalUnits: supply.total_units_count,
      totalAmount: supply.total_cost,
    }
  }, [supply, tr])

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        onClick={onClose}
      >
        <div
          className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full overflow-hidden my-8"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 bg-slate-50/60">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-bold text-slate-900">
                  {supply.reference_number || `${tr('Поставка', 'Supply')} #${supply.id.slice(0, 8).toUpperCase()}`}
                </h2>
                <SupplyStatusBadge status={supply.status} />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {tr('Постачальник:', 'Supplier:')}{' '}
                <strong className="text-slate-700">{supply.supplier?.name}</strong> •{' '}
                {tr('Призначення:', 'Destination:')}{' '}
                <strong className="text-slate-700">{supply.location?.name}</strong>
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
                onClick={() => exportSupplyToExcel(supply, locale)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors cursor-pointer shadow-xs"
                title={tr('Експорт в Excel (.xlsx)', 'Export to Excel (.xlsx)')}
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span className="hidden sm:inline">Excel</span>
              </button>
              {supply.status === 'pending' && (
                <button
                  type="button"
                  onClick={() => onEdit(supply)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{tr('Редагувати', 'Edit')}</span>
                </button>
              )}
              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
            {/* Summary Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-[11px] font-semibold uppercase text-slate-400">
                  {tr('Усього одиниць', 'Total Units')}
                </div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">
                  {supply.total_units_count} {tr('шт.', 'pcs')} ({supply.total_items_count} SKUs)
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-[11px] font-semibold uppercase text-slate-400">
                  {tr('Закупівельна сума', 'Total Supplier Cost')}
                </div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">
                  ₴{supply.total_cost.toFixed(2)}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200/60">
                <div className="text-[11px] font-semibold uppercase text-blue-600">
                  {tr('Роздрібна оцінка', 'Retail Value Snapshot')}
                </div>
                <div className="text-lg font-bold text-blue-900 mt-0.5">
                  ₴{supply.total_selling_value.toFixed(2)}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200/60">
                <div className="text-[11px] font-semibold uppercase text-emerald-600">
                  {tr('Очікувана маржа', 'Expected Margin')}
                </div>
                <div className="text-lg font-bold text-emerald-800 mt-0.5">
                  +₴{expectedProfit.toFixed(2)}
                </div>
              </div>
            </div>

            {supply.notes && (
              <div className="p-3.5 bg-amber-50/50 border border-amber-200/60 rounded-xl text-xs text-slate-700 flex items-start gap-2">
                <FileText className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-slate-800">
                    {tr('Примітки до поставки: ', 'Supply Notes: ')}
                  </span>
                  {supply.notes}
                </div>
              </div>
            )}

            {/* Status Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <div className="text-xs font-bold text-slate-800">
                  {tr('Статус поставки та контроль залишків', 'Supply Status & Stock Control')}
                </div>
                <p className="text-[11px] text-slate-500">
                  {tr(
                    `Залишки зараховуються на локацію "${supply.location?.name}" лише коли статус "Отримано".`,
                    `Stock is only counted at "${supply.location?.name}" while status is "Received".`
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {(['pending', 'received', 'cancelled'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={isStatusUpdating || supply.status === st}
                    onClick={() => onStatusChange(supply.id, st)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50 ${
                      supply.status === st
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {statusLabel(st)}
                  </button>
                ))}
              </div>
            </div>

            {/* Items Table */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                {tr('Позиції поставки та зафіксовані ціни', 'Supplied Product Items & Price Snapshots')}
              </h3>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                      <th className="py-2.5 px-4">{tr('Товар', 'Product')}</th>
                      <th className="py-2.5 px-3">{tr('SKU / Штрихкод', 'SKU / Barcode')}</th>
                      <th className="py-2.5 px-3 text-right">{tr('К-сть', 'Qty')}</th>
                      <th className="py-2.5 px-3 text-right">{tr('Закупівля', 'Cost Snapshot')}</th>
                      <th className="py-2.5 px-3 text-right">{tr('Роздріб', 'Retail Snapshot')}</th>
                      <th className="py-2.5 px-4 text-right">{tr('Сума закупівлі', 'Line Cost')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {supply.supply_items.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">
                            {item.product?.name || tr('Невідомий товар', 'Unknown Product')}
                          </div>
                          {item.product?.category_name && (
                            <div className="text-[11px] text-slate-400">{item.product.category_name}</div>
                          )}
                        </td>
                        <td className="py-3 px-3 font-mono text-[11px] text-slate-600">
                          <div>{item.product?.sku}</div>
                          {item.product?.barcode && (
                            <div className="text-slate-400">{item.product.barcode}</div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-slate-900">{item.quantity}</td>
                        <td className="py-3 px-3 text-right text-slate-700">
                          ₴{item.cost_price.toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-right font-semibold text-blue-700">
                          ₴{item.selling_price.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-slate-900">
                          ₴{item.line_cost_total.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Clean printable waybill portal rendered to document.body */}
      <PrintWaybillPortal data={printableData} />
    </>
  )
}
