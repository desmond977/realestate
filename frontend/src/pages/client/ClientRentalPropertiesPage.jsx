import { Building2, CalendarDays, Clock3, MapPin, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { propertyImageUrl } from '../../api/client'
import { rentalPropertiesApi } from '../../services/clientApi'
import { formatMoney } from '../../utils/formatters'

function dateLabel(value) {
  if (!value) return 'Not specified'
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? 'Not specified'
    : new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

function frequencyLabel(value) {
  if (!value) return 'Rent'
  return value.replaceAll('_', ' ').replace(/\b\w/g, (character) => character.toUpperCase())
}

function paymentStatus(item) {
  const due = Number(item.rent_amount_due || 0)
  const paid = Number(item.rent_amount_paid || 0)
  if (due > 0 && paid >= due) return { label: 'Paid', style: 'bg-emerald-600/95' }
  if (item.next_rent_due_date && item.next_rent_due_date < new Date().toISOString().slice(0, 10)) {
    return { label: 'Overdue', style: 'bg-red-600/95' }
  }
  if (paid > 0) return { label: 'Part-paid', style: 'bg-amber-500/95' }
  return { label: 'Outstanding', style: 'bg-slate-700/90' }
}

export function ClientRentalPropertiesPage() {
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    rentalPropertiesApi.list()
      .then((response) => {
        if (active) setProperties(response.data.data?.properties || [])
      })
      .catch(() => {
        if (active) setError('Unable to load your rented properties. Please try again later.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 sm:space-y-8">
      <header className="overflow-hidden rounded-3xl border border-line/80 bg-panel shadow-sm">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div>
            
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">My properties</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Properties connected to your account.</p>
          </div>
          {!loading && !error ? (
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-line bg-canvas px-3.5 py-2 text-sm font-medium text-ink">
              <Building2 size={16} className="text-brand" />
              {properties.length} {properties.length === 1 ? 'property' : 'properties'}
            </span>
          ) : null}
        </div>
      </header>

      {loading ? (
        <div role="status" className="rounded-2xl border border-line bg-panel p-6 text-sm text-muted shadow-sm">Loading your rental properties…</div>
      ) : null}

      {error ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">{error}</div>
      ) : null}

      {!loading && !error && properties.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line bg-panel px-5 py-12 text-center shadow-sm sm:py-16">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand/10 text-brand"><Building2 size={25} /></span>
          <h2 className="mt-4 text-lg font-semibold text-ink">No active rental properties</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">Properties will appear here when they are connected to your account.</p>
        </div>
      ) : null}

      <section aria-label="Active rented properties" className="grid gap-5 md:grid-cols-2">
        {properties.map((item) => {
          const rentalProperty = item.rental_property || {}
          const property = rentalProperty.property || {}
          const imageUrl = propertyImageUrl(property)
          const title = rentalProperty.name || property.title || 'Rental property'
          const amountPaid = Number(item.rent_amount_paid || 0)
          const serviceChargeOnly = item.service_charge_only
          const payment = serviceChargeOnly ? null : paymentStatus(item)

          return (
            <article key={item.rental_id} className="group w-4/5 overflow-hidden rounded-3xl border border-line/80 bg-panel shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-ink/[0.05] md:w-auto">
              <div className="relative h-36 overflow-hidden bg-canvas sm:h-60">
                <img
                  src={imageUrl}
                  alt={title}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  onError={(event) => { event.currentTarget.src = '/assets/property-placeholder.svg' }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-transparent" />
                <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-emerald-600/95 px-2.5 py-1 text-[10px] font-semibold capitalize text-white shadow-sm sm:left-4 sm:top-4 sm:px-3 sm:py-1.5 sm:text-xs">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />{serviceChargeOnly ? 'Service charge property' : `${item.status || 'Active'} tenancy`}
                </span>
                {!serviceChargeOnly ? <span className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-semibold text-white shadow-sm sm:right-4 sm:top-4 sm:px-3 sm:py-1.5 sm:text-xs ${payment.style}`}>{payment.label}</span> : null}
                <div className="absolute inset-x-3 bottom-3 text-white sm:inset-x-4 sm:bottom-4">
                  <h2 className="truncate text-base font-bold drop-shadow sm:text-2xl">{title}</h2>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-white/85 sm:text-sm">
                    <MapPin size={13} className="sm:h-[15px] sm:w-[15px]" />{rentalProperty.location || property.location || 'Location unavailable'}
                  </p>
                </div>
              </div>

              <div className="space-y-3 p-3 sm:space-y-5 sm:p-5">
                {!serviceChargeOnly ? <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  <div className="rounded-xl bg-canvas p-2.5 sm:rounded-2xl sm:p-3.5">
                    <p className="text-[10px] font-medium text-muted sm:text-xs">Rental amount</p>
                    <p className="mt-1 truncate text-sm font-bold tabular-nums text-ink sm:mt-1.5 sm:text-base">{formatMoney(item.rental_amount)}</p>
                    <p className="mt-0.5 text-[10px] text-muted sm:text-xs">{frequencyLabel(item.rental_frequency)}</p>
                  </div>
                  <div className="rounded-xl bg-canvas p-2.5 sm:rounded-2xl sm:p-3.5">
                    <p className="text-[10px] font-medium text-muted sm:text-xs">Tenant</p>
                    <p className="mt-1.5 flex items-center gap-1.5 truncate text-xs font-semibold text-ink sm:mt-2 sm:gap-2 sm:text-sm"><UserRound size={13} className="shrink-0 text-brand sm:h-[15px] sm:w-[15px]" />{item.tenant?.full_name || 'Tenant'}</p>
                  </div>
                </div> : null}

                {serviceChargeOnly ? <div className="flex items-center gap-2 border-t border-line pt-3 text-xs sm:pt-4 sm:text-sm"><CalendarDays size={15} className="shrink-0 text-brand" /><span className="text-muted">Active since</span><span className="font-semibold text-ink">{dateLabel(item.active_since)}</span></div> : <div className="rounded-xl border border-line p-3 sm:rounded-2xl sm:p-4">
                  <p className="text-[10px] text-muted sm:text-xs">Paid <span className="font-semibold tabular-nums text-ink">{formatMoney(amountPaid)}</span></p>
                  <p className="mt-2 flex items-center gap-1.5 border-t border-line pt-2 text-[10px] text-muted sm:text-xs"><CalendarDays size={13} className="text-brand" />Due date: <span className="font-semibold text-ink">{dateLabel(item.lease_end_date)}</span></p>
                </div>}

                {!serviceChargeOnly ? <div className="grid gap-2 border-t border-line pt-3 sm:grid-cols-2 sm:gap-3 sm:pt-4">
                  <div className="flex items-start gap-2.5">
                    <CalendarDays size={14} className="mt-0.5 shrink-0 text-brand sm:h-4 sm:w-4" />
                    <div><p className="text-[10px] font-medium text-muted sm:text-xs">Lease starts</p><p className="mt-0.5 text-xs font-semibold text-ink sm:mt-1 sm:text-sm">{dateLabel(item.lease_start_date)}</p></div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Clock3 size={14} className="mt-0.5 shrink-0 text-brand sm:h-4 sm:w-4" />
                    <div><p className="text-[10px] font-medium text-muted sm:text-xs">Lease ends</p><p className="mt-0.5 text-xs font-semibold text-ink sm:mt-1 sm:text-sm">{dateLabel(item.lease_end_date)}</p></div>
                  </div>
                </div> : null}

                {!serviceChargeOnly && rentalProperty.description ? <p className="border-t border-line pt-3 text-xs leading-5 text-muted sm:pt-4 sm:text-sm sm:leading-6">{rentalProperty.description}</p> : null}
              </div>
            </article>
          )
        })}
      </section>
    </div>
  )
}
