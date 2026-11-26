import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/api'
import { useI18n } from '../i18n/i18n'
import { getApiErrorMessage } from '../utils/apiError'
import { AlertCircle, CheckCircle2, KeyRound, Settings2, Users } from 'lucide-react'

interface UserRecord {
  id: string
  email: string
  role: 'admin' | 'cashier' | 'stockkeeper'
  location_id?: string | null
  location_name?: string | null
  checkbox_login?: string | null
  has_checkbox_pin: boolean
}

interface LocationOption {
  id: string
  name: string
}

export function FiscalSettingsManager({ token }: { token: string | null }) {
  const { tr } = useI18n()
  const queryClient = useQueryClient()
  const [taxCodeDraft, setTaxCodeDraft] = useState<string | null>(null)
  const [apiUrlDraft, setApiUrlDraft] = useState<string | null>(null)
  const [savedMsg, setSavedMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [editingUserId, setEditingUserId] = useState<string | null>(null)
  const [userLogin, setUserLogin] = useState('')
  const [userPin, setUserPin] = useState('')
  const [userLocationId, setUserLocationId] = useState('')

  const { data: settings } = useQuery<{ checkbox_api_url: string; checkbox_default_tax_code: string | number | null }>({
    queryKey: ['fiscal_settings'],
    queryFn: async () => (await api.get('/api/v1/fiscal_settings')).data,
    enabled: !!token,
  })

  const apiUrl = apiUrlDraft ?? settings?.checkbox_api_url ?? 'https://api.checkbox.in.ua/api/v1'
  const taxCode =
    taxCodeDraft ?? (settings?.checkbox_default_tax_code != null ? String(settings.checkbox_default_tax_code) : '')

  const { data: users = [] } = useQuery<UserRecord[]>({
    queryKey: ['users'],
    queryFn: async () => (await api.get('/api/v1/users')).data,
    enabled: !!token,
  })

  const { data: locations = [] } = useQuery<LocationOption[]>({
    queryKey: ['locations'],
    queryFn: async () => (await api.get('/locations')).data,
    enabled: !!token,
  })

  const saveSettingsMutation = useMutation({
    mutationFn: async () => {
      const trimmedTax = taxCode.trim()
      if (trimmedTax && !/^\d+$/.test(trimmedTax)) {
        throw new Error(tr('Код податку має бути цілим невід’ємним числом', 'Tax code must be a non-negative integer'))
      }

      const trimmedUrl = apiUrl.trim()
      if (trimmedUrl && !trimmedUrl.startsWith('https://')) {
        throw new Error(tr('URL API Checkbox має починатися з https://', 'Checkbox API URL must start with https://'))
      }

      return (
        await api.patch('/api/v1/fiscal_settings', {
          fiscal_settings: {
            checkbox_api_url: trimmedUrl,
            checkbox_default_tax_code: trimmedTax ? Number(trimmedTax) : null,
          },
        })
      ).data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fiscal_settings'] })
      setTaxCodeDraft(null)
      setApiUrlDraft(null)
      setErrorMsg(null)
      setSavedMsg(tr('Глобальні налаштування Checkbox збережено!', 'Global Checkbox settings saved!'))
      setTimeout(() => setSavedMsg(null), 3000)
    },
    onError: (err: unknown) => {
      const fallback = err instanceof Error ? err.message : tr('Не вдалося зберегти налаштування', 'Failed to save settings')
      setErrorMsg(getApiErrorMessage(err, fallback))
    },
  })

  const updateUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const payload: Record<string, string | null> = {
        checkbox_login: userLogin.trim() || null,
        location_id: userLocationId || null,
      }
      if (userPin.trim()) {
        payload.checkbox_pin_code = userPin.trim()
      }
      return (await api.patch(`/api/v1/users/${userId}`, { user: payload })).data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      setEditingUserId(null)
      setUserPin('')
      setErrorMsg(null)
      setSavedMsg(tr('Дані касира Checkbox оновлено!', 'Cashier Checkbox credentials updated!'))
      setTimeout(() => setSavedMsg(null), 3000)
    },
    onError: (err: unknown) => {
      setErrorMsg(getApiErrorMessage(err, tr('Не вдалося оновити дані касира', 'Failed to update cashier credentials')))
    },
  })

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-red-700 text-xs font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {savedMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-emerald-700 text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      {/* Global Tax & API Settings */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
            <Settings2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {tr('Глобальні налаштування Checkbox (ПРРО)', 'Global Checkbox (PRRO) Settings')}
            </h2>
            <p className="text-xs text-slate-500">
              {tr(
                'Код податку за замовчуванням для всіх чеків та URL API Checkbox',
                'Default tax code for all receipts and Checkbox API URL'
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {tr('Код податку Checkbox (напр. 1 = ПДВ 20%, порожньо = Без ПДВ)', 'Checkbox Tax Code (e.g. 1 = VAT 20%, blank = No VAT)')}
            </label>
            <input
              type="text"
              value={taxCode}
              onChange={(e) => setTaxCodeDraft(e.target.value)}
              placeholder={tr('Залиште порожнім для Без ПДВ', 'Leave blank for No VAT')}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {tr('Checkbox API URL', 'Checkbox API URL')}
            </label>
            <input
              type="text"
              value={apiUrl}
              onChange={(e) => setApiUrlDraft(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-xs"
            />
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => saveSettingsMutation.mutate()}
            disabled={saveSettingsMutation.isPending}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
          >
            {saveSettingsMutation.isPending ? tr('Збереження...', 'Saving...') : tr('Зберегти налаштування', 'Save Settings')}
          </button>
        </div>
      </div>

      {/* Cashiers Checkbox Credentials */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {tr('Облікові дані касирів Checkbox', 'Cashier Checkbox Credentials')}
            </h2>
            <p className="text-xs text-slate-500">
              {tr(
                'Призначте кожному касиру власний логін та PIN-код Checkbox для підпису чеків та змін',
                'Assign each cashier their personal Checkbox login & PIN code for signing receipts and shifts'
              )}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-3">{tr('Користувач', 'User')}</th>
                <th className="py-2.5 px-3">{tr('Роль', 'Role')}</th>
                <th className="py-2.5 px-3">{tr('Локація', 'Location')}</th>
                <th className="py-2.5 px-3">{tr('Логін Checkbox', 'Checkbox Login')}</th>
                <th className="py-2.5 px-3">{tr('PIN', 'PIN')}</th>
                <th className="py-2.5 px-3 text-right">{tr('Дії', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const isEditing = editingUserId === u.id
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3 font-medium text-slate-900">{u.email}</td>
                    <td className="py-3 px-3 capitalize text-slate-600">{u.role}</td>
                    <td className="py-3 px-3">
                      {isEditing ? (
                        <select
                          value={userLocationId}
                          onChange={(e) => setUserLocationId(e.target.value)}
                          className="px-2 py-1 border border-slate-200 rounded-lg bg-white text-xs"
                        >
                          <option value="">{tr('Не призначено', 'Unassigned')}</option>
                          {locations.map((loc) => (
                            <option key={loc.id} value={loc.id}>
                              {loc.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-slate-600">{u.location_name || '—'}</span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      {isEditing ? (
                        <input
                          type="text"
                          value={userLogin}
                          onChange={(e) => setUserLogin(e.target.value)}
                          placeholder="checkbox_login"
                          className="px-2 py-1 border border-slate-200 rounded-lg text-xs w-36"
                        />
                      ) : (
                        <span className="font-mono text-slate-700">{u.checkbox_login || '—'}</span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      {isEditing ? (
                        <input
                          type="password"
                          value={userPin}
                          onChange={(e) => setUserPin(e.target.value)}
                          placeholder={u.has_checkbox_pin ? '••••' : 'PIN'}
                          className="px-2 py-1 border border-slate-200 rounded-lg text-xs w-24"
                        />
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <KeyRound className="w-3 h-3" />
                          {u.has_checkbox_pin ? tr('Задано', 'Set') : tr('Немає', 'None')}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateUserMutation.mutate(u.id)}
                            disabled={updateUserMutation.isPending}
                            className="px-2.5 py-1 bg-blue-600 text-white rounded-lg font-semibold cursor-pointer"
                          >
                            {tr('Зберегти', 'Save')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingUserId(null)}
                            className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-lg cursor-pointer"
                          >
                            {tr('Скасувати', 'Cancel')}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingUserId(u.id)
                            setUserLogin(u.checkbox_login || '')
                            setUserPin('')
                            setUserLocationId(u.location_id || '')
                          }}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-600 rounded-lg font-medium cursor-pointer"
                        >
                          {tr('Налаштувати', 'Configure')}
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
