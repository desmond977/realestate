import { Loader2, Settings2, User } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { formatMoney } from '../utils/formatters'
import { applyBranding, getPersistedBranding, persistBranding } from '../utils/theme.js'

const defaultConfig = {
  target_type: 'monthly',
  target_amount: 250000,
  company_name: '',
  company_email: '',
  company_phone: '',
  company_address: '',
  company_logo: null,
  brand_color: '#166534',
  rental_management_enabled: true,
  tenant_management_enabled: true,
  real_estate_management_enabled: true,
}

export function SettingsPage() {
  const [config, setConfig] = useState(() => ({ ...defaultConfig, ...getPersistedBranding() }))
  const [saved, setSaved] = useState(false)
  const [refreshing, setRefreshing] = useState(true)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true

    async function loadSettings() {
      try {
        const response = await api.get('/settings/company')

        if (active) {
          const nextSettings = { ...defaultConfig, ...response.data.data.settings }
          setConfig(nextSettings)
          applyBranding(nextSettings)
          persistBranding(nextSettings)
          setError('')
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Company settings could not be loaded.')
        }
      } finally {
        if (active) {
          setRefreshing(false)
        }
      }
    }

    loadSettings()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      applyBranding({
        brand_color: config.brand_color,
      })
    })

    return () => window.cancelAnimationFrame(frame)
  }, [config.brand_color])

  function updateField(field, value) {
    setConfig((current) => {
      const next = { ...current, [field]: value }
      if (field === 'rental_management_enabled' && !value) next.tenant_management_enabled = false
      return next
    })
    setSaved(false)
  }

  async function submitSettings(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setSaved(false)

    try {
      const saveConfig = { ...config }
      delete saveConfig.theme_mode
      const response = await api.put('/settings/company', saveConfig)
      const nextSettings = { ...defaultConfig, ...response.data.data.settings }
      setConfig(nextSettings)
      applyBranding(nextSettings)
      persistBranding(nextSettings)
      window.dispatchEvent(new Event('estateopsSettingsUpdated'))
      setSaved(true)
    } catch (err) {
      const errors = err.response?.data?.errors
      setError(
        errors
          ? Object.values(errors).flat().join(' ')
          : err.response?.data?.message || 'Company settings could not be saved.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const targetLabels = { weekly: 'Weekly', monthly: 'Monthly', yearly: 'Yearly' }
  const targetHint = `${targetLabels[config.target_type] || 'Monthly'} progress starts fresh with each new ${config.target_type === 'weekly' ? 'week' : config.target_type === 'yearly' ? 'year' : 'month'}.`

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-line bg-panel p-6 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-brand">Settings</p>
            <h1 className="mt-2 text-2xl font-semibold text-ink">Admin & dashboard setup</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted">
              Update administrator contact details, manage modules, and set the active sales target for the dashboard.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-4 py-2 text-sm text-ink">
            <Settings2 size={18} /> Company settings
            {refreshing ? <Loader2 size={14} className="animate-spin text-muted" /> : null}
          </div>
        </div>
      </div>

      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <form
          onSubmit={submitSettings}
          className="rounded-3xl border border-line bg-panel p-6 shadow-sm"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-medium text-ink">Company name</span>
              <input
                value={config.company_name}
                onChange={(event) => updateField('company_name', event.target.value)}
                className="mt-2 w-full rounded-xl border border-line bg-white px-3 py-3 text-sm outline-none focus:border-brand"
                placeholder="Your company name"
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-ink">Company email</span>
              <input
                type="email"
                value={config.company_email}
                onChange={(event) => updateField('company_email', event.target.value)}
                className="mt-2 w-full rounded-xl border border-line bg-white px-3 py-3 text-sm outline-none focus:border-brand"
                placeholder="contact@company.com"
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="text-sm font-medium text-ink">Company phone</span>
              <input
                value={config.company_phone}
                onChange={(event) => updateField('company_phone', event.target.value)}
                className="mt-2 w-full rounded-xl border border-line bg-white px-3 py-3 text-sm outline-none focus:border-brand"
                placeholder="0803 000 0000"
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="text-sm font-medium text-ink">Company address</span>
              <input
                value={config.company_address}
                onChange={(event) => updateField('company_address', event.target.value)}
                className="mt-2 w-full rounded-xl border border-line bg-white px-3 py-3 text-sm outline-none focus:border-brand"
                placeholder="Street, City, Country"
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="text-sm font-medium text-ink">Company logo</span>
              <input
                type="file"
                accept="image/*"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null
                  if (!file) return
                  const reader = new FileReader()
                  reader.onload = () => {
                    updateField('company_logo', reader.result)
                  }
                  reader.readAsDataURL(file)
                }}
                className="mt-2 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm outline-none file:mr-4 file:rounded-full file:border-0 file:bg-brand file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
              />
              {config.company_logo ? (
                <div className="mt-4 flex items-center gap-4 rounded-3xl border border-line bg-canvas p-4">
                  <img src={config.company_logo} alt="Company logo" className="h-16 w-16 rounded-md object-contain" />
                  <p className="text-sm text-muted">Preview of the company logo shown across the app.</p>
                </div>
              ) : null}
            </label>
          </div>

          <div className="mt-6 rounded-3xl border border-line bg-canvas p-5">
            <p className="text-sm font-semibold text-ink">Appearance</p>
            <p className="mt-2 text-sm text-muted">Customize the dashboard brand accent color.</p>

            <div className="mt-4 rounded-2xl border border-line bg-white p-4">
              <p className="text-sm font-medium text-ink">Brand accent</p>
              <p className="mt-2 text-sm text-muted">Pick a primary brand color for buttons, links, and highlights.</p>

              <div className="mt-4 flex flex-wrap gap-2">
                {['#166534', '#0d6efd', '#8b5cf6', '#f59e0b', '#ef4444'].map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => updateField('brand_color', color)}
                    className={`h-10 w-10 rounded-xl border-2 ${
                      config.brand_color === color ? 'border-brand' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                    aria-label={`Select ${color}`}
                  />
                ))}
              </div>

              <div className="mt-4 flex items-center gap-3">
                <input
                  type="color"
                  value={config.brand_color}
                  onChange={(event) => updateField('brand_color', event.target.value)}
                  className="h-10 w-16 cursor-pointer rounded-xl border border-line bg-white p-0"
                />
                <span className="text-sm font-medium text-ink">{config.brand_color}</span>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-3xl border border-line bg-canvas p-5">
            <p className="text-sm font-semibold text-ink">Module Management</p>
            <label className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-line bg-white p-4">
              <span>
                <span className="block text-sm font-medium text-ink">Rental</span>
                <span className="mt-1 block text-sm text-muted">Parent feature for Tenant and Service Charge management.</span>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={Boolean(config.rental_management_enabled)}
                onChange={(event) => updateField('rental_management_enabled', event.target.checked)}
                className="h-5 w-5 shrink-0 accent-brand"
              />
            </label>
            <label className="mt-3 flex items-center justify-between gap-4 rounded-2xl border border-line bg-white p-4">
              <span>
                <span className="block text-sm font-medium text-ink">Tenant</span>
                <span className="mt-1 block text-sm text-muted">Enable tenant onboarding, rental allocation, and rent payments.</span>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={Boolean(config.tenant_management_enabled)}
                disabled={!config.rental_management_enabled}
                onChange={(event) => updateField('tenant_management_enabled', event.target.checked)}
                className="relative h-6 w-11 shrink-0 appearance-none rounded-full bg-slate-300 transition-colors checked:bg-brand after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-sm after:transition-transform after:content-[''] checked:after:translate-x-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              />
            </label>
            <p className="mt-3 text-sm text-muted">Service Charge is automatically enabled whenever Rental is on.</p>
            <label className="mt-3 flex items-center justify-between gap-4 rounded-2xl border border-line bg-white p-4">
              <span>
                <span className="block text-sm font-medium text-ink">Real Estate Management</span>
                <span className="mt-1 block text-sm text-muted">Enable property, allocation, client, and sales features.</span>
              </span>
              <input type="checkbox" role="switch" checked={Boolean(config.real_estate_management_enabled)} onChange={(event) => updateField('real_estate_management_enabled', event.target.checked)} className="relative h-6 w-11 shrink-0 appearance-none rounded-full bg-slate-300 transition-colors checked:bg-brand after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-sm after:transition-transform after:content-[''] checked:after:translate-x-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40" />
            </label>
          </div>

          {config.real_estate_management_enabled ? <div className="mt-6 rounded-3xl border border-line bg-canvas p-5">
            <p className="text-sm font-semibold text-ink">Dashboard target</p>
            <p className="mt-2 text-sm text-muted">Choose the reporting cycle for your revenue goal.</p>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                { value: 'weekly', title: 'Weekly', detail: 'Resets every Monday' },
                { value: 'monthly', title: 'Monthly', detail: 'Resets on the 1st' },
                { value: 'yearly', title: 'Yearly', detail: 'Resets each January' },
              ].map((option) => {
                const selected = config.target_type === option.value
                return (
                  <label
                    key={option.value}
                    className={`cursor-pointer rounded-2xl border p-4 transition ${
                      selected
                        ? 'border-brand bg-brand/5 ring-2 ring-brand/10'
                        : 'border-line bg-white hover:border-brand/40'
                    }`}
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span>
                        <span className="block text-sm font-semibold text-ink">{option.title}</span>
                        <span className="mt-1 block text-xs text-muted">{option.detail}</span>
                      </span>
                      <input
                        type="radio"
                        name="targetType"
                        value={option.value}
                        checked={selected}
                        onChange={() => updateField('target_type', option.value)}
                        className="mt-0.5 h-4 w-4 accent-brand"
                      />
                    </span>
                  </label>
                )
              })}
            </div>

            <label className="mt-4 block rounded-2xl border border-line bg-white p-4">
              <span className="text-sm font-semibold text-ink">{targetLabels[config.target_type] || 'Monthly'} revenue goal</span>
              <span className="mt-1 block text-xs text-muted">Revenue progress starts over when this cycle renews.</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={config.target_amount}
                onChange={(event) => updateField('target_amount', Number(event.target.value))}
                className="mt-3 w-full rounded-xl border border-line bg-white px-3 py-3 text-sm outline-none focus:border-brand"
              />
            </label>

            <p className="mt-4 text-sm text-muted">{targetHint}</p>
          </div> : null}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
            {saved ? (
              <p className="text-sm font-medium text-brand">Settings saved.</p>
            ) : null}
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-dark"
            >
              {submitting ? <Loader2 size={16} className="mr-2 animate-spin" /> : null}
              Save settings
            </button>
          </div>
        </form>

        <aside className="space-y-4 rounded-3xl border border-line bg-panel p-6 shadow-sm">
          <div className="flex items-center gap-3 text-sm font-semibold text-ink">
            <User size={18} /> Current admin profile
          </div>

          <div className="rounded-3xl bg-white p-4 text-sm text-ink shadow-sm">
            <p className="font-semibold">Company Name</p>
            <p className="mt-1 text-muted">{config.company_name || config.company_email || 'Not set yet'}</p>
          </div>

          <div className="rounded-3xl bg-white p-4 text-sm text-ink shadow-sm">
            <p className="font-semibold">Company Email</p>
            <p className="mt-1 text-muted">{config.company_email || config.company_email || 'Not set yet'}</p>
          </div>

          <div className="rounded-3xl bg-white p-4 text-sm text-ink shadow-sm">
            <p className="font-semibold">Company Phone</p>
            <p className="mt-1 text-muted">{config.company_phone || config.company_phone || 'Not set yet'}</p>
          </div>

          <div className="rounded-3xl bg-white p-4 text-sm text-ink shadow-sm">
            <p className="font-semibold">Company Address</p>
            <p className="mt-1 text-muted">{config.company_address || config.company_address || 'Not set yet'}</p>
          </div>          

          <div className="rounded-3xl bg-white p-4 text-sm text-ink shadow-sm">
            <p className="font-semibold">Active dashboard target</p>
            <p className="mt-1 text-muted">
              {`${targetLabels[config.target_type] || 'Monthly'} ${formatMoney(config.target_amount)}`}
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
