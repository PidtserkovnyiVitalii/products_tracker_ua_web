import { AlertTriangle, Power } from 'lucide-react'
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
  isTest?: boolean
  shift: ShiftInfo | null
  isOpening: boolean
  isClosing: boolean
  onOpenShift: () => void
  onCloseShift: () => void
}

export function ShiftStatusBar({
  locationName,
  isTest,
  shift,
  isOpening,
  isClosing,
  onOpenShift,
  onCloseShift,
}: ShiftStatusBarProps) {
  const { tr } = useI18n()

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
