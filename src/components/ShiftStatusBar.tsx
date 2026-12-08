import { Link } from '@tanstack/react-router'
import { AlertTriangle, Info, Power, Settings2 } from 'lucide-react'
import { useI18n } from '../i18n/i18n'

export interface ShiftInfo {
  id: string
  user_email: string
  status: string
  opened_at?: string | null
  overdue?: boolean
}

interface ShiftStatusBarProps {
  locationName: string
  fiscalConfigured?: boolean
  isAdmin?: boolean
  isTest?: boolean
  shift: ShiftInfo | null
  isOpening: boolean
  isClosing: boolean
  onOpenShift: () => void
  onCloseShift: () => void
}

export function ShiftStatusBar({
  locationName,
  fiscalConfigured = true,
  isAdmin = false,
  isTest,
  shift,
  isOpening,
  isClosing,
  onOpenShift,
  onCloseShift,
}: ShiftStatusBarProps) {
  const { tr } = useI18n()

  if (!fiscalConfigured) {
    return (
      <div className="p-4 bg-amber-50/70 rounded-2xl border border-amber-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="p-2 bg-amber-100 text-amber-700 rounded-xl shrink-0">
            <Info className="w-4 h-4" />
          </div>
          <div className="text-xs text-amber-900 space-y-0.5">
            <div className="font-bold">
              {tr(
                `Фіскалізацію для локації «${locationName}» не увімкнено`,
                `Fiscalization is not enabled for "${locationName}"`
              )}
            </div>
            <p className="text-amber-800">
              {tr(
                'Продажі проводяться як внутрішні (нефіскальні) транзакції. Щоб увімкнути ПРРО Checkbox, адміністратор має вручну увімкнути фіскалізацію та налаштувати ліцензійний ключ.',
                'Sales are recorded as internal (non-fiscal) transactions. An administrator must manually enable fiscalization and configure the license key to use Checkbox PRRO.'
              )}
            </p>
          </div>
        </div>

        {isAdmin && (
          <Link
            to="/management"
            search={{ tab: 'fiscal' }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-amber-900 bg-white hover:bg-amber-100/60 border border-amber-300 rounded-xl shrink-0 transition-colors"
          >
            <Settings2 className="w-3.5 h-3.5" />
            {tr('Налаштувати ПРРО', 'Configure PRRO')}
          </Link>
        )}
      </div>
    )
  }

  return (
    <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-xs font-bold text-slate-800">
          {tr('Каса ПРРО:', 'PRRO Register:')} {locationName}
        </span>
        {isTest && (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
            TEST MODE
          </span>
        )}
        {shift ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            {tr('Зміна відкрита', 'Shift Open')} ({shift.user_email})
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
            <span className="w-2 h-2 rounded-full bg-slate-400" />
            {tr('Зміна закрита', 'Shift Closed')}
          </span>
        )}
        {shift?.overdue && (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200">
            <AlertTriangle className="w-3.5 h-3.5" />
            {tr('Зміна відкрита > 20 год — закрийте Z-звіт!', 'Shift open > 20h — close Z-report!')}
          </span>
        )}
      </div>

      <div>
        {shift ? (
          <button
            type="button"
            onClick={onCloseShift}
            disabled={isClosing}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl cursor-pointer disabled:opacity-50"
          >
            <Power className="w-3.5 h-3.5" />
            {isClosing ? tr('Закриття...', 'Closing...') : tr('Закрити зміну (Z-звіт)', 'Close Shift (Z-Report)')}
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenShift}
            disabled={isOpening}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl cursor-pointer disabled:opacity-50"
          >
            <Power className="w-3.5 h-3.5" />
            {isOpening ? tr('Відкриття...', 'Opening...') : tr('Відкрити зміну', 'Open Shift')}
          </button>
        )}
      </div>
    </div>
  )
}
