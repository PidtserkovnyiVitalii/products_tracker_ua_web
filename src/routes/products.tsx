import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, useEffect, useRef, useMemo, type FormEvent, type ReactNode } from 'react'
import axios from 'axios'
import { api } from '../api/api'
import { useAuthStore } from '../store/authStore'
import { useI18n } from '../i18n/i18n'
import {
  Package,
  Plus,
  Search,
  FolderTree,
  MapPin,
  Edit3,
  Trash2,
  AlertCircle,
  ShieldAlert,
  CheckCircle2,
  X,
  FileX2,
  Layers,
  Barcode,
  ScanBarcode,
  Printer,
  CheckSquare,
  ChevronDown,
  ShoppingCart,
  ArrowRight,
  TrendingUp,
} from 'lucide-react'
import { useCartStore } from '../store/cartStore'
import { BarcodeScannerModal } from '../components/BarcodeScannerModal'
import { PriceStickerModal } from '../components/PriceStickerModal'

function IconActionTooltip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="relative group/tooltip inline-flex">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-medium whitespace-nowrap opacity-0 group-hover/tooltip:opacity-100 group-focus-within/tooltip:opacity-100 transition-opacity duration-150 shadow-md z-20"
      >
        {label}
      </span>
    </div>
  )
}

export const Route = createFileRoute('/products')({
  validateSearch: (
    search: Record<string, unknown>
  ): {
    location_id?: string
    location_ids?: string
    category_id?: string
    category_ids?: string
    query?: string
  } => ({
    location_id: (search.location_id as string) || undefined,
    location_ids: (search.location_ids as string) || undefined,
    category_id: (search.category_id as string) || undefined,
    category_ids: (search.category_ids as string) || undefined,
    query: (search.query as string) || undefined,
  }),
  component: ProductsPage,
})

interface StockRecord {
  id?: string
  location_id: string
  location_name: string
  quantity: number
}

interface PriceHistorySnapshot {
  id: string
  supply_id: string
  reference_number?: string | null
  supply_status?: string | null
  supplier_name?: string | null
  location_name?: string | null
  quantity: number
  cost_price: number
  selling_price: number
  received_at?: string | null
  created_at: string
}

interface ProductRecord {
  id: string
  name: string
  sku: string
  barcode?: string
  price: number
  description?: string
  category_id?: string
  category?: {
    id: string
    name: string
    slug: string
  }
  total_stock: number
  stocks: StockRecord[]
  price_history?: PriceHistorySnapshot[]
  created_at: string
}

interface CategoryOption {
  id: string
  name: string
}

interface LocationOption {
  id: string
  name: string
}

function PriceHistoryModal({
  product,
  onClose,
}: {
  product: ProductRecord
  onClose: () => void
}) {
  const { tr } = useI18n()
  const history = product.price_history || []
  const latestSnapshot = history[0]

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full overflow-hidden my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {tr('Історія цін поставок', 'Supply Price History')} — {product.name}
              </h3>
              <p className="text-xs text-slate-500 font-mono">
                {product.sku} • {tr('Поточна роздрібна ціна:', 'Current Retail Price:')} ₴
                {product.price.toFixed(2)}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] font-bold uppercase text-slate-400">
                {tr('Поточна ціна продажу', 'Current Selling Price')}
              </div>
              <div className="text-lg font-bold text-slate-900 mt-0.5">
                ₴{product.price.toFixed(2)}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/70">
              <div className="text-[10px] font-bold uppercase text-amber-700">
                {tr('Остання закупівельна ціна', 'Latest Supplier Cost')}
              </div>
              <div className="text-lg font-bold text-amber-900 mt-0.5">
                {latestSnapshot ? `₴${latestSnapshot.cost_price.toFixed(2)}` : '—'}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200/70">
              <div className="text-[10px] font-bold uppercase text-emerald-700">
                {tr('Остання маржа на одиниці', 'Latest Unit Margin')}
              </div>
              <div className="text-lg font-bold text-emerald-900 mt-0.5">
                {latestSnapshot
                  ? `+₴${(latestSnapshot.selling_price - latestSnapshot.cost_price).toFixed(2)}`
                  : '—'}
              </div>
            </div>
          </div>

          {history.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-xs text-slate-500">
              {tr(
                'Для цього товару ще немає записів про ціни в поставках.',
                'No supply price snapshots recorded for this product yet.'
              )}
            </div>
          ) : (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                    <th className="py-2.5 px-4">{tr('Поставка / Дата', 'Supply / Date')}</th>
                    <th className="py-2.5 px-3">{tr('Постачальник і локація', 'Supplier & Store')}</th>
                    <th className="py-2.5 px-3">{tr('Статус', 'Status')}</th>
                    <th className="py-2.5 px-3 text-right">{tr('К-сть', 'Qty')}</th>
                    <th className="py-2.5 px-3 text-right">{tr('Закупівля', 'Cost Price')}</th>
                    <th className="py-2.5 px-4 text-right">{tr('Роздріб', 'Selling Price')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {history.map((snap) => (
                    <tr key={snap.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">
                          {snap.reference_number || `SUP-${snap.supply_id.slice(0, 6).toUpperCase()}`}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {new Date(snap.received_at || snap.created_at).toLocaleDateString('nl-NL', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                          })}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-800">
                          {snap.supplier_name || tr('Невідомий постачальник', 'Unknown Supplier')}
                        </div>
                        <div className="text-[11px] text-slate-400">{snap.location_name}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            snap.supply_status === 'received'
                              ? 'bg-emerald-50 text-emerald-700'
                              : snap.supply_status === 'cancelled'
                                ? 'bg-red-50 text-red-700'
                                : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {snap.supply_status === 'received'
                            ? tr('Отримано', 'received')
                            : snap.supply_status === 'cancelled'
                              ? tr('Скасовано', 'cancelled')
                              : tr('Очікує', 'pending')}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-slate-700">
                        {snap.quantity}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-amber-800">
                        ₴{snap.cost_price.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-blue-700">
                        ₴{snap.selling_price.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function ProductModal({
  product,
  categories,
  onClose,
  onSubmit,
  isPending,
  errorMsg,
}: {
  product?: ProductRecord | null
  categories: CategoryOption[]
  onClose: () => void
  onSubmit: (data: {
    name: string
    sku: string
    price: number
    barcode?: string
    description?: string
    category_id?: string
  }) => void
  isPending: boolean
  errorMsg: string | null
}) {
  const { tr } = useI18n()
  const [name, setName] = useState(product?.name || '')
  const [sku, setSku] = useState(product?.sku || '')
  const [price, setPrice] = useState(product?.price != null ? String(product.price) : '0.00')
  const [barcode, setBarcode] = useState(product?.barcode || '')
  const [description, setDescription] = useState(product?.description || '')
  const [categoryId, setCategoryId] = useState(product?.category_id || '')
  const [isScannerOpen, setIsScannerOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !sku.trim()) return
    onSubmit({
      name: name.trim(),
      sku: sku.trim(),
      price: Math.max(0, parseFloat(price) || 0),
      barcode: barcode.trim() || undefined,
      description: description.trim() || undefined,
      category_id: categoryId || undefined,
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-lg w-full p-6 my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {product ? tr('Редагувати товар', 'Edit Product') : tr('Новий товар', 'New Product')}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {product
                ? tr('Оновіть дані товару в каталозі', 'Update product details in catalog')
                : tr('Зареєструйте нову позицію в каталозі', 'Register a new item in the catalog')}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              {tr('Назва товару *', 'Product Name *')}
            </label>
            <input
              ref={inputRef}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Конструктор LEGO City 60316"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50/50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                {tr('SKU (Унікальний код) *', 'SKU (Unique Code) *')}
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                placeholder="e.g. SKU-LEGO-60316"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50/50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                {tr('Роздрібна ціна (₴) *', 'Retail Price (₴) *')}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50/50"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                {tr('Штрихкод (EAN/UPC)', 'Barcode (EAN/UPC)')}
              </label>
              <button
                type="button"
                onClick={() => setIsScannerOpen(true)}
                className="text-xs text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <ScanBarcode className="w-3.5 h-3.5" />
                <span>{tr('Сканувати', 'Scan')}</span>
              </button>
            </div>
            <div className="relative">
              <input
                type="text"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="e.g. 5702017161914"
                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50/50"
              />
              <button
                type="button"
                onClick={() => setIsScannerOpen(true)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                title={tr('Сканувати штрихкод камерою', 'Scan barcode with camera')}
              >
                <ScanBarcode className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              {tr('Категорія', 'Category')}
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50/50"
            >
              <option value="">{tr('-- Без категорії --', '-- No Category --')}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              {tr('Опис', 'Description')}
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={tr('Опис та характеристики товару...', 'Product description and details...')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50/50"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              {tr('Скасувати', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={isPending || !name.trim() || !sku.trim()}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              {isPending
                ? tr('Збереження...', 'Saving...')
                : product
                  ? tr('Зберегти зміни', 'Save Changes')
                  : tr('Створити товар', 'Create Product')}
            </button>
          </div>
        </form>

        <BarcodeScannerModal
          isOpen={isScannerOpen}
          onClose={() => setIsScannerOpen(false)}
          onScan={(scanned) => setBarcode(scanned)}
          title={tr('Сканувати штрихкод товару', 'Scan Product Barcode')}
        />
      </div>
    </div>
  )
}

function QuickWriteOffModal({
  product,
  locations,
  onClose,
  onSuccess,
}: {
  product: ProductRecord
  locations: LocationOption[]
  onClose: () => void
  onSuccess: () => void
}) {
  const { tr } = useI18n()
  const initialLocId = locations.find((l) => (product.stocks.find((s) => s.location_id === l.id)?.quantity || 0) > 0)?.id || locations[0]?.id || ''
  const [locationId, setLocationId] = useState(initialLocId)
  const currentStock = product.stocks.find((s) => s.location_id === locationId)?.quantity || 0

  const [quantity, setQuantity] = useState<number>(Math.min(1, Math.max(0, currentStock)))
  const [reason, setReason] = useState<'defect' | 'personal_use' | 'loss' | 'marketing' | 'other'>('defect')
  const [notes, setNotes] = useState('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const handleLocationChange = (locId: string) => {
    setLocationId(locId)
    const stock = product.stocks.find((s) => s.location_id === locId)?.quantity || 0
    if (quantity > stock) {
      setQuantity(Math.max(1, stock))
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!locationId || quantity <= 0) return

    if (quantity > currentStock) {
      setErrorMsg(
        tr(
          `Кількість (${quantity}) перевищує залишок на локації (${currentStock} шт.)`,
          `Quantity (${quantity}) exceeds available stock (${currentStock} pcs)`
        )
      )
      return
    }

    setIsPending(true)
    setErrorMsg(null)

    try {
      await api.post('/api/v1/write_offs', {
        location_id: locationId,
        reason,
        notes: notes.trim() || undefined,
        items: [
          {
            product_id: product.id,
            quantity,
          },
        ],
      })
      onSuccess()
    } catch (err: unknown) {
      let msg = tr('Не вдалося списати товар', 'Failed to write off product')
      if (axios.isAxiosError(err) && err.response?.data?.errors) {
        msg = typeof err.response.data.errors === 'string'
          ? err.response.data.errors
          : JSON.stringify(err.response.data.errors)
      }
      setErrorMsg(msg)
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
              <FileX2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {tr('Списати товар', 'Write Off Product')}
              </h3>
              <p className="text-xs text-slate-500 truncate max-w-xs">{product.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              {tr('Локація (Склад / Магазин)', 'Location (Warehouse / Store)')}
            </label>
            <select
              value={locationId}
              onChange={(e) => handleLocationChange(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 bg-slate-50/50"
            >
              {locations.map((loc) => {
                const stock = product.stocks.find((s) => s.location_id === loc.id)
                const qty = stock ? stock.quantity : 0
                return (
                  <option key={loc.id} value={loc.id}>
                    {loc.name} ({tr('Залишок:', 'Stock:')} {qty} {tr('шт.', 'pcs')})
                  </option>
                )
              })}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                {tr('Кількість', 'Quantity')}
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                  className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  -
                </button>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, currentStock)}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-full text-center py-2 rounded-xl border border-slate-200 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-rose-500 bg-slate-50/50"
                />
                <button
                  type="button"
                  onClick={() => setQuantity((prev) => (currentStock > 0 ? Math.min(currentStock, prev + 1) : prev + 1))}
                  className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  +
                </button>
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {tr('Доступно:', 'Available:')} <span className="font-semibold text-slate-700">{currentStock}</span> {tr('шт.', 'pcs')}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                {tr('Причина списання', 'Reason')}
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value as 'defect' | 'personal_use' | 'loss' | 'marketing' | 'other')}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 bg-slate-50/50"
              >
                <option value="defect">{tr('Брак / Пошкодження', 'Defect / Damaged')}</option>
                <option value="personal_use">{tr('Власні потреби', 'Personal Use')}</option>
                <option value="loss">{tr('Втрата / Нестача', 'Loss / Shortage')}</option>
                <option value="marketing">{tr('Маркетинг / Зразки', 'Marketing / Samples')}</option>
                <option value="other">{tr('Інше', 'Other')}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              {tr('Примітка (необов’язково)', 'Note (optional)')}
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={tr('Опишіть деталі списання (наприклад, пошкоджено при розвантаженні)', 'Describe write-off details (e.g. damaged during unloading)')}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500 bg-slate-50/50 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              {tr('Скасувати', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={isPending || currentStock <= 0}
              className="px-5 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <FileX2 className="w-4 h-4" />
              {isPending ? tr('Списання...', 'Writing off...') : tr('Підтвердити списання', 'Confirm Write-Off')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function ProductsPage() {
  const { tr } = useI18n()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const token = useAuthStore((state) => state.token)
  const {
    location_id: searchLocationId,
    location_ids: searchLocationIds,
    category_id: searchCategoryId,
    category_ids: searchCategoryIds,
    query: searchParamQuery,
  } = Route.useSearch()
  const navigate = useNavigate({ from: '/products' })

  const [searchQuery, setSearchQuery] = useState(searchParamQuery || '')
  const [prevSearchParam, setPrevSearchParam] = useState(searchParamQuery)

  if (searchParamQuery !== prevSearchParam) {
    setPrevSearchParam(searchParamQuery)
    setSearchQuery(searchParamQuery || '')
  }

  const selectedCategoryIds: string[] = useMemo(() => {
    if (searchCategoryIds) return (searchCategoryIds as string).split(',').filter(Boolean)
    if (searchCategoryId) return [searchCategoryId as string]
    return []
  }, [searchCategoryIds, searchCategoryId])

  const selectedLocationIds: string[] = useMemo(() => {
    if (searchLocationIds) return (searchLocationIds as string).split(',').filter(Boolean)
    if (searchLocationId) return [searchLocationId as string]
    return []
  }, [searchLocationIds, searchLocationId])

  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false)
  const [isLocationMenuOpen, setIsLocationMenuOpen] = useState(false)

  const categoryMenuRef = useRef<HTMLDivElement>(null)
  const locationMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(e.target as Node)) {
        setIsCategoryMenuOpen(false)
      }
      if (locationMenuRef.current && !locationMenuRef.current.contains(e.target as Node)) {
        setIsLocationMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const toggleCategory = (catId: string) => {
    const next = selectedCategoryIds.includes(catId)
      ? selectedCategoryIds.filter((id) => id !== catId)
      : [...selectedCategoryIds, catId]
    navigate({
      search: (prev) => ({
        ...prev,
        category_ids: next.length > 0 ? next.join(',') : undefined,
        category_id: undefined,
      }),
    })
  }

  const toggleLocation = (locId: string) => {
    const next = selectedLocationIds.includes(locId)
      ? selectedLocationIds.filter((id) => id !== locId)
      : [...selectedLocationIds, locId]
    navigate({
      search: (prev) => ({
        ...prev,
        location_ids: next.length > 0 ? next.join(',') : undefined,
        location_id: undefined,
      }),
    })
  }

  const clearAllFilters = () => {
    navigate({
      search: (prev) => ({
        ...prev,
        category_id: undefined,
        category_ids: undefined,
        location_id: undefined,
        location_ids: undefined,
      }),
    })
  }

  const cartItems = useCartStore((state) => state.items)
  const addToCart = useCartStore((state) => state.addItem)

  const [isSearchScannerOpen, setIsSearchScannerOpen] = useState(false)
  const [isProductModalOpen, setIsProductModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<ProductRecord | null>(null)
  const [writeOffProduct, setWriteOffProduct] = useState<ProductRecord | null>(null)
  const [modalError, setModalError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  // Selection & Price Sticker Printing state
  const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(new Set())
  const [stickerModalProducts, setStickerModalProducts] = useState<ProductRecord[] | null>(null)
  const [priceHistoryProduct, setPriceHistoryProduct] = useState<ProductRecord | null>(null)

  const toggleSelectProduct = (id: string) => {
    setSelectedProductIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const toggleSelectAll = (allIds: string[]) => {
    if (selectedProductIds.size === allIds.length && allIds.length > 0) {
      setSelectedProductIds(new Set())
    } else {
      setSelectedProductIds(new Set(allIds))
    }
  }

  const canManage = user?.role === 'admin' || user?.role === 'stockkeeper'

  // Fetch Products
  const { data: products = [], isLoading, error } = useQuery<ProductRecord[]>({
    queryKey: ['products', searchQuery, selectedCategoryIds, selectedLocationIds],
    queryFn: async () => {
      const params: Record<string, string> = {}
      if (searchQuery.trim()) params.query = searchQuery.trim()
      if (selectedCategoryIds.length > 0) params.category_ids = selectedCategoryIds.join(',')
      if (selectedLocationIds.length > 0) params.location_ids = selectedLocationIds.join(',')
      const res = await api.get('/api/v1/products', { params })
      return res.data
    },
    enabled: !!token,
  })

  // Fetch total count for unfiltered catalog total
  const { data: allProductsCount = 0 } = useQuery<number>({
    queryKey: ['products', 'total_count'],
    queryFn: async () => {
      const res = await api.get('/api/v1/products')
      return Array.isArray(res.data) ? res.data.length : 0
    },
    enabled: !!token,
  })

  // Fetch Categories for dropdown filter
  const { data: categories = [] } = useQuery<CategoryOption[]>({
    queryKey: ['categories', 'flat'],
    queryFn: async () => {
      const res = await api.get('/api/v1/categories')
      return res.data
    },
    enabled: !!token,
  })

  // Fetch Locations for stock adjustment modal
  const { data: locations = [] } = useQuery<LocationOption[]>({
    queryKey: ['locations'],
    queryFn: async () => {
      const res = await api.get('/locations')
      return res.data
    },
    enabled: !!token,
  })

  const productMutation = useMutation({
    mutationFn: async (data: {
      name: string
      sku: string
      price: number
      barcode?: string
      description?: string
      category_id?: string
    }) => {
      if (editingProduct) {
        const res = await api.put(`/api/v1/products/${editingProduct.id}`, { product: data })
        return res.data
      } else {
        const res = await api.post('/api/v1/products', { product: data })
        return res.data
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      setIsProductModalOpen(false)
      setEditingProduct(null)
      setModalError(null)
      setSuccessMsg(
        editingProduct
          ? tr('Товар успішно оновлено!', 'Product updated successfully!')
          : tr('Товар успішно створено!', 'Product created successfully!')
      )
      setTimeout(() => setSuccessMsg(null), 3000)
    },
    onError: (err: unknown) => {
      let msg = tr('Не вдалося зберегти товар', 'Failed to save product')
      if (axios.isAxiosError(err) && err.response?.data?.errors) {
        msg = typeof err.response.data.errors === 'string'
          ? err.response.data.errors
          : JSON.stringify(err.response.data.errors)
      }
      setModalError(msg)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.delete(`/api/v1/products/${id}`)
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      setSuccessMsg(tr('Товар переміщено в архів.', 'Product archived.'))
      setTimeout(() => setSuccessMsg(null), 3000)
    },
    onError: (err: unknown) => {
      let msg = tr('Не вдалося видалити товар', 'Failed to delete product')
      if (axios.isAxiosError(err) && err.response?.data?.errors) {
        msg = typeof err.response.data.errors === 'string'
          ? err.response.data.errors
          : JSON.stringify(err.response.data.errors)
      }
      alert(msg)
    },
  })

  if (!token) {
    return (
      <div className="max-w-md mx-auto my-12 p-8 bg-white border border-slate-200 rounded-2xl shadow-sm text-center">
        <ShieldAlert className="w-12 h-12 text-amber-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-800">
          {tr('Потрібна авторизація', 'Authentication Required')}
        </h2>
        <p className="text-sm text-slate-500 mt-2 mb-6">
          {tr('Увійдіть у систему, щоб переглядати товари та залишки.', 'You must sign in to view products and inventory.')}
        </p>
        <Link
          to="/login"
          className="inline-flex py-2.5 px-5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl text-sm"
        >
          {tr('Увійти зараз', 'Sign In Now')}
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto py-8 px-4">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Package className="w-7 h-7 text-blue-600" />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">
                {tr('Товари та Залишки', 'Products & Inventory')}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200/60">
                {searchQuery.trim() || selectedCategoryIds.length > 0 || selectedLocationIds.length > 0
                  ? `${tr('Показано', 'Showing')}: ${products.length} ${tr('з', 'of')} ${allProductsCount || products.length}`
                  : `${products.length} ${tr('товарів', 'products')}`}
              </span>
            </div>
            <p className="text-sm text-slate-500">
              {tr('Каталог товарів і актуальні залишки по локаціях', 'Catalog items and real-time stock across locations')}
            </p>
          </div>
        </div>

        {canManage && (
          <button
            onClick={() => {
              setEditingProduct(null)
              setModalError(null)
              setIsProductModalOpen(true)
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {tr('Новий товар', 'New Product')}
          </button>
        )}
      </div>

      {successMsg && (
        <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2.5 text-emerald-700 text-sm">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Search, Category & Location Filter Bar */}
      <div className="flex flex-col md:flex-row items-center gap-3 mb-3 bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="relative flex-1 w-full flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr('Пошук за назвою, SKU або штрихкодом...', 'Search by name, SKU, or barcode...')}
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50/50"
            />
          </div>
          <button
            type="button"
            onClick={() => setIsSearchScannerOpen(true)}
            className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 border border-blue-200/80 transition-colors cursor-pointer flex-shrink-0"
            title={tr('Сканувати штрихкод камерою', 'Scan barcode with camera')}
          >
            <ScanBarcode className="w-4 h-4" />
            <span className="hidden sm:inline">{tr('Сканувати штрихкод', 'Scan Barcode')}</span>
          </button>
        </div>

        {/* Multi-Category Filter Dropdown */}
        <div className="relative w-full md:w-56" ref={categoryMenuRef}>
          <button
            type="button"
            onClick={() => {
              setIsCategoryMenuOpen(!isCategoryMenuOpen)
              setIsLocationMenuOpen(false)
            }}
            className="w-full flex items-center justify-between pl-3.5 pr-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer text-slate-700"
          >
            <div className="flex items-center gap-2 truncate">
              <FolderTree className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="truncate">
                {selectedCategoryIds.length === 0
                  ? tr('Усі категорії', 'All Categories')
                  : `${tr('Категорії', 'Categories')} (${selectedCategoryIds.length})`}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </button>

          {isCategoryMenuOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-30 max-h-64 overflow-y-auto space-y-1">
              <div className="px-2 py-1 text-xs font-semibold text-slate-400 uppercase tracking-wider flex justify-between items-center">
                <span>{tr('Фільтр категорій', 'Filter Categories')}</span>
                {selectedCategoryIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      navigate({
                        search: (prev) => ({
                          ...prev,
                          category_ids: undefined,
                          category_id: undefined,
                        }),
                      })
                    }}
                    className="text-blue-600 hover:underline font-normal text-[11px] cursor-pointer"
                  >
                    {tr('Очистити', 'Clear')}
                  </button>
                )}
              </div>
              {categories.map((c) => {
                const checked = selectedCategoryIds.includes(c.id)
                return (
                  <label
                    key={c.id}
                    className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-slate-50 cursor-pointer text-xs text-slate-700 select-none"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCategory(c.id)}
                      className="w-3.5 h-3.5 rounded text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer"
                    />
                    <span className="truncate font-medium">{c.name}</span>
                  </label>
                )
              })}
            </div>
          )}
        </div>

        {/* Multi-Location Filter Dropdown */}
        <div className="relative w-full md:w-56" ref={locationMenuRef}>
          <button
            type="button"
            onClick={() => {
              setIsLocationMenuOpen(!isLocationMenuOpen)
              setIsCategoryMenuOpen(false)
            }}
            className="w-full flex items-center justify-between pl-3.5 pr-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer text-slate-700"
          >
            <div className="flex items-center gap-2 truncate">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="truncate">
                {selectedLocationIds.length === 0
                  ? tr('Усі локації', 'All Locations')
                  : `${tr('Локації', 'Locations')} (${selectedLocationIds.length})`}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </button>

          {isLocationMenuOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-30 max-h-64 overflow-y-auto space-y-1">
              <div className="px-2 py-1 text-xs font-semibold text-slate-400 uppercase tracking-wider flex justify-between items-center">
                <span>{tr('Фільтр локацій', 'Filter Locations')}</span>
                {selectedLocationIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      navigate({
                        search: (prev) => ({
                          ...prev,
                          location_ids: undefined,
                          location_id: undefined,
                        }),
                      })
                    }}
                    className="text-blue-600 hover:underline font-normal text-[11px] cursor-pointer"
                  >
                    {tr('Очистити', 'Clear')}
                  </button>
                )}
              </div>
              {locations.map((loc) => {
                const checked = selectedLocationIds.includes(loc.id)
                return (
                  <label
                    key={loc.id}
                    className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-slate-50 cursor-pointer text-xs text-slate-700 select-none"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleLocation(loc.id)}
                      className="w-3.5 h-3.5 rounded text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer"
                    />
                    <span className="truncate font-medium">{loc.name}</span>
                  </label>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Active Filter Chips */}
      {(selectedCategoryIds.length > 0 || selectedLocationIds.length > 0) && (
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {selectedCategoryIds.map((catId) => {
            const cat = categories.find((c) => c.id === catId)
            return (
              <div
                key={catId}
                className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-50/90 border border-blue-200 rounded-xl text-xs text-blue-900"
              >
                <FolderTree className="w-3 h-3 text-blue-600 shrink-0" />
                <span className="font-medium">{cat?.name || tr('Категорія', 'Category')}</span>
                <button
                  type="button"
                  onClick={() => toggleCategory(catId)}
                  className="hover:text-blue-600 p-0.5 rounded hover:bg-blue-100 transition-colors cursor-pointer"
                  title={tr('Прибрати фільтр категорії', 'Remove category filter')}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )
          })}

          {selectedLocationIds.map((locId) => {
            const loc = locations.find((l) => l.id === locId)
            return (
              <div
                key={locId}
                className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50/90 border border-emerald-200 rounded-xl text-xs text-emerald-900"
              >
                <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                <span className="font-medium">{loc?.name || tr('Локація', 'Location')}</span>
                <button
                  type="button"
                  onClick={() => toggleLocation(locId)}
                  className="hover:text-emerald-600 p-0.5 rounded hover:bg-emerald-100 transition-colors cursor-pointer"
                  title={tr('Прибрати фільтр локації', 'Remove location filter')}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )
          })}

          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs text-slate-500 hover:text-slate-800 underline px-1 py-1 cursor-pointer font-medium"
          >
            {tr('Очистити всі фільтри', 'Clear all filters')}
          </button>
        </div>
      )}

      {/* Products List */}
      {!isLoading && !error && products.length > 0 && (
        <div className="flex items-center justify-between px-1 mb-3 text-xs text-slate-500">
          {canManage ? (
            <label className="flex items-center gap-2 cursor-pointer hover:text-slate-800 select-none font-medium">
              <input
                type="checkbox"
                checked={selectedProductIds.size === products.length && products.length > 0}
                onChange={() => toggleSelectAll(products.map((p) => p.id))}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer"
              />
              <span>
                {tr(`Вибрати всі (${products.length})`, `Select all (${products.length})`)}
              </span>
            </label>
          ) : (
            <span className="font-medium text-slate-600">
              {tr('Каталог товарів', 'Product Catalog')}
            </span>
          )}
          <span>
            {tr(`Показано товарів: ${products.length}`, `Showing ${products.length} products`)}
          </span>
        </div>
      )}

      {isLoading ? (
        <div className="text-center py-12 text-slate-400">
          {tr('Завантаження каталогу...', 'Loading catalog...')}
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 text-red-700 rounded-xl text-sm">
          {tr('Не вдалося завантажити товари. Перевірте підключення.', 'Failed to load products. Please check connection.')}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-16 bg-white border border-dashed border-slate-300 rounded-2xl">
          <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h3 className="font-semibold text-slate-700">
            {tr('Товарів не знайдено', 'No products found')}
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            {selectedCategoryIds.length > 0 || selectedLocationIds.length > 0
              ? tr(
                  'Жоден товар не відповідає активним фільтрам. Спробуйте очистити фільтри категорій або локацій.',
                  'No products match the active filters. Try clearing category or location filter.'
                )
              : tr('Спробуйте змінити пошуковий запит.', 'Try adjusting your search query.')}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {products.map((item) => {
            const hasStock = item.total_stock > 0
            const isSelected = selectedProductIds.has(item.id)
            const cartItem = cartItems.find((ci) => ci.product.id === item.id)
            const cartQuantity = cartItem ? cartItem.quantity : 0

            const filteredLocationUnits = selectedLocationIds.length > 0
              ? item.stocks
                  .filter((st) => selectedLocationIds.includes(st.location_id))
                  .reduce((sum, st) => sum + st.quantity, 0)
              : null

            return (
              <div
                key={item.id}
                className={`bg-white border rounded-2xl p-5 shadow-xs transition-all flex flex-col md:flex-row md:items-start justify-between gap-6 ${
                  isSelected ? 'border-blue-500 ring-2 ring-blue-100 bg-blue-50/20' : 'border-slate-200/80 hover:border-slate-300'
                }`}
              >
                {/* Checkbox & Product Info */}
                <div className="flex items-start gap-3 flex-1">
                  {canManage && (
                    <div className="pt-1">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectProduct(item.id)}
                        className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer"
                      />
                    </div>
                  )}

                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900">{item.name}</h3>
                      {item.category && (
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-medium transition-all ${
                            selectedCategoryIds.includes(item.category.id)
                              ? 'bg-blue-600 text-white font-semibold shadow-xs'
                              : 'bg-blue-50 text-blue-700'
                          }`}
                        >
                          {item.category.name}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-slate-500">
                      <span className="flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-md">
                        <Layers className="w-3.5 h-3.5 text-slate-400" />
                        SKU: {item.sku}
                      </span>
                      {item.barcode && (
                        <span className="flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-md">
                          <Barcode className="w-3.5 h-3.5 text-slate-400" />
                          {item.barcode}
                        </span>
                      )}
                    </div>

                    {item.description && (
                      <p className="text-xs text-slate-600 line-clamp-2 mt-1">{item.description}</p>
                    )}

                    {/* Stock Breakdown per Location */}
                    <div className="pt-3 border-t border-slate-100">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                        {tr('Залишок по локаціях:', 'Stock per Location:')}
                      </div>
                      {item.stocks.length === 0 ? (
                        <div className="text-xs text-slate-400 italic">
                          {tr('Залишків ще не зафіксовано', 'No stock recorded yet')}
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {item.stocks.map((st) => {
                            const isCurrentLocation = selectedLocationIds.includes(st.location_id)
                            return (
                              <div
                                key={st.location_id}
                                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs transition-all ${
                                  isCurrentLocation
                                    ? 'border-blue-400 bg-blue-50/80 text-blue-900 font-semibold ring-1 ring-blue-300'
                                    : 'border-slate-200 bg-slate-50/70 text-slate-700'
                                }`}
                              >
                                <MapPin
                                  className={`w-3 h-3 ${isCurrentLocation ? 'text-blue-600' : 'text-slate-400'}`}
                                />
                                <span className="font-medium">{st.location_name}:</span>
                                <span className="font-bold">{st.quantity}</span>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Side: Price, Units & Actions */}
                <div className="flex md:flex-col items-end justify-between md:justify-start gap-4">
                  {/* Price & Stock info */}
                  <div className="flex items-end gap-6 md:flex-col md:items-end md:gap-2">
                    <div className="text-right">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {tr('Ціна', 'Price')}
                      </div>
                      <div className="text-xl font-black text-slate-950 mt-0.5">
                        {Number(item.price || 0).toLocaleString('uk-UA', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}{' '}
                        ₴
                      </div>
                    </div>

                    <div className="text-right">
                      {filteredLocationUnits !== null ? (
                        <>
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">
                            {selectedLocationIds.length === 1
                              ? tr('На локації', 'Location Units')
                              : tr('Вибрані локації', 'Selected Units')}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 justify-end">
                            <span className="text-2xl font-black text-blue-700">
                              {filteredLocationUnits}
                            </span>
                            <span className="text-xs text-slate-400 font-medium">
                              ({tr('Усього:', 'Total:')} {item.total_stock})
                            </span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            {tr('Усього одиниць', 'Total Units')}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span
                              className={`text-2xl font-black ${
                                hasStock ? 'text-slate-900' : 'text-red-500'
                              }`}
                            >
                              {item.total_stock}
                            </span>
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                hasStock
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {hasStock ? tr('В наявності', 'In Stock') : tr('Немає в наявності', 'Out of Stock')}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5">
                    <IconActionTooltip label={tr('Додати до кошика продажу', 'Add to sales cart')}>
                      <button
                        type="button"
                        onClick={() => addToCart(item)}
                        aria-label={tr('Додати до кошика продажу', 'Add to sales cart')}
                        className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl flex items-center gap-1 transition-colors shadow-xs cursor-pointer"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        {cartQuantity > 0 && (
                          <span className="bg-blue-800 text-white rounded-full px-1.5 py-0.2 text-[10px] font-bold">
                            {cartQuantity}
                          </span>
                        )}
                      </button>
                    </IconActionTooltip>

                    {canManage && (
                      <>
                        <IconActionTooltip label={tr('Історія цін поставок', 'View Supply Price History')}>
                          <button
                            type="button"
                            onClick={() => setPriceHistoryProduct(item)}
                            aria-label={tr('Історія цін поставок', 'View Supply Price History')}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors cursor-pointer"
                          >
                            <TrendingUp className="w-4 h-4" />
                          </button>
                        </IconActionTooltip>
                        <IconActionTooltip label={tr('Друкувати цінник зі штрихкодом', 'Print Price Sticker')}>
                          <button
                            type="button"
                            onClick={() => setStickerModalProducts([item])}
                            aria-label={tr('Друкувати цінник зі штрихкодом', 'Print Price Sticker')}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </IconActionTooltip>
                        <IconActionTooltip label={tr('Списати товар (брак, власні потреби тощо)', 'Write off product (defect, personal use, etc.)')}>
                          <button
                            type="button"
                            onClick={() => {
                              setWriteOffProduct(item)
                            }}
                            aria-label={tr('Списати товар (брак, власні потреби тощо)', 'Write off product (defect, personal use, etc.)')}
                            className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl flex items-center transition-colors cursor-pointer"
                          >
                            <FileX2 className="w-4 h-4" />
                          </button>
                        </IconActionTooltip>
                        <IconActionTooltip label={tr('Редагувати товар', 'Edit product')}>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(item)
                              setModalError(null)
                              setIsProductModalOpen(true)
                            }}
                            aria-label={tr('Редагувати товар', 'Edit product')}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        </IconActionTooltip>
                        <IconActionTooltip label={tr('Архівувати товар', 'Archive product')}>
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                confirm(
                                  tr(
                                    `Архівувати товар "${item.name}"?`,
                                    `Archive product "${item.name}"?`
                                  )
                                )
                              ) {
                                deleteMutation.mutate(item.id)
                              }
                            }}
                            aria-label={tr('Архівувати товар', 'Archive product')}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </IconActionTooltip>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal for Creating or Editing Product */}
      {isProductModalOpen && (
        <ProductModal
          product={editingProduct}
          categories={categories}
          onClose={() => {
            setIsProductModalOpen(false)
            setEditingProduct(null)
          }}
          onSubmit={(data) => productMutation.mutate(data)}
          isPending={productMutation.isPending}
          errorMsg={modalError}
        />
      )}

      {/* Modal for Quick Write-Off */}
      {writeOffProduct && (
        <QuickWriteOffModal
          product={writeOffProduct}
          locations={locations}
          onClose={() => setWriteOffProduct(null)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['products'] })
            setWriteOffProduct(null)
            setSuccessMsg(tr('Товар успішно списано!', 'Product written off successfully!'))
            setTimeout(() => setSuccessMsg(null), 3500)
          }}
        />
      )}

      {/* Barcode Scanner Modal for Search */}
      <BarcodeScannerModal
        isOpen={isSearchScannerOpen}
        onClose={() => setIsSearchScannerOpen(false)}
        onScan={(scanned) => {
          setSearchQuery(scanned)
          navigate({
            search: (prev) => ({
              ...prev,
              query: scanned,
            }),
          })
        }}
        title={tr('Сканувати штрихкод для пошуку', 'Scan Barcode to Search')}
      />

      {/* Floating Batch Actions Bar */}
      {selectedProductIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-4 border border-slate-800 animate-in fade-in slide-in-from-bottom-4">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-blue-400" />
            <span className="text-sm font-semibold">
              {tr(
                `Вибрано товарів: ${selectedProductIds.size}`,
                `${selectedProductIds.size} ${selectedProductIds.size === 1 ? 'product' : 'products'} selected`
              )}
            </span>
          </div>

          <div className="h-4 w-px bg-slate-700" />

          <button
            onClick={() => {
              const selected = products.filter((p) => selectedProductIds.has(p.id))
              setStickerModalProducts(selected)
            }}
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-md shadow-blue-500/20"
          >
            <Printer className="w-4 h-4" />
            {tr(`Друкувати цінники (${selectedProductIds.size})`, `Print Stickers (${selectedProductIds.size})`)}
          </button>

          <button
            onClick={() => setSelectedProductIds(new Set())}
            className="text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            {tr('Зняти виділення', 'Deselect all')}
          </button>
        </div>
      )}

      {/* Price Sticker Printing Modal */}
      {stickerModalProducts && (
        <PriceStickerModal
          isOpen={!!stickerModalProducts}
          onClose={() => setStickerModalProducts(null)}
          products={stickerModalProducts}
          onProductUpdated={() => {
            queryClient.invalidateQueries({ queryKey: ['products'] })
          }}
        />
      )}

      {/* Supply Price History Modal */}
      {priceHistoryProduct && (
        <PriceHistoryModal
          product={priceHistoryProduct}
          onClose={() => setPriceHistoryProduct(null)}
        />
      )}

      {/* Floating Checkout Bar */}
      {cartItems.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 backdrop-blur-md text-white px-5 py-3 rounded-2xl shadow-2xl border border-slate-700/60 flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-xl text-white">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-300 font-medium">
                {tr('Кошик активний', 'Cart Active')}
              </div>
              <div className="text-sm font-bold">
                {cartItems.reduce((sum, i) => sum + i.quantity, 0)} {tr('шт.', 'items')} • ₴
                {cartItems
                  .reduce((sum, i) => sum + i.quantity * i.price, 0)
                  .toFixed(2)}
              </div>
            </div>
          </div>
          <Link
            to="/sales"
            search={{ openCheckout: true }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <span>{tr('Перейти до оформлення', 'Proceed to Checkout')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </div>
  )
}
