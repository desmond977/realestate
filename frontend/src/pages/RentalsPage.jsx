import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useOutletContext, useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { canManageRentals } from '../auth/permissions'
import { formatMoney } from '../utils/formatters'

const statuses = ['active', 'expired', 'terminated']
const frequencies = ['annually']

const emptyForm = {
  property_id: '',
  property_name: '',
  property_location: '',
  property_description: '',
  client_id: '',
  rental_amount: '',
  rental_frequency: 'annually',
  lease_start_date: '',
  lease_end_date: '',
  status: 'active',
  notes: '',
}

function getApiError(error, fallback) {
  const errors = error.response?.data?.errors

  if (errors) {
    return Object.values(errors).flat().join(' ')
  }

  return error.response?.data?.message || fallback
}

function formatDate(value) {
  if (!value) return '—'

  const normalized = String(value).slice(0, 10)
  const parsed = new Date(`${normalized}T00:00:00`)
  return Number.isNaN(parsed.getTime()) ? 'â€”' : parsed.toLocaleDateString()
}

function frequencyLabel(frequency) {
  return frequency === 'annually' ? 'Yearly' : frequency
}

function StatusBadge({ status }) {
  const styles = {
    active: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    expired: 'border-slate-200 bg-slate-100 text-slate-700',
    terminated: 'border-red-200 bg-red-50 text-red-700',
  }

  return (
    <span className={`inline-flex rounded-md border px-2 py-1 text-xs font-semibold capitalize ${styles[status] || styles.active}`}>
      {status}
    </span>
  )
}

function RentalFormModal({ initialValues, mode, clients, properties, onClose, onSubmit, submitting, error }) {
  const [form, setForm] = useState(initialValues)

  function updateField(field, value) {
    setForm((current) => {
      if (field !== 'lease_start_date' || mode !== 'create' || !value) {
        return { ...current, [field]: value }
      }

      const [year, month, day] = value.split('-').map(Number)
      const endOfTargetMonth = new Date(Date.UTC(year + 1, month, 0)).getUTCDate()
      const leaseEndDate = `${year + 1}-${String(month).padStart(2, '0')}-${String(Math.min(day, endOfTargetMonth)).padStart(2, '0')}`

      return { ...current, lease_start_date: value, lease_end_date: leaseEndDate }
    })
  }

  function handleSubmit(event) {
    event.preventDefault()
    onSubmit({
      ...form,
      property_id: Number(form.property_id),
      client_id: Number(form.client_id),
      rental_amount: Number(form.rental_amount),
    })
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/50 px-0 py-0 backdrop-blur-sm sm:px-4 sm:py-6">
      <div className="mx-auto min-h-screen w-full max-w-3xl border border-line bg-panel shadow-2xl sm:min-h-0 sm:rounded-lg">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-panel px-4 py-4 sm:px-5">
          <div>
            <h3 className="text-lg font-semibold text-ink">{mode === 'create' ? 'Add rental' : 'Edit rental'}</h3>
            <p className="text-sm text-muted">Record the property, tenant, and lease terms.</p>
          </div>
          <button type="button" className="rounded-md p-2 text-muted hover:bg-canvas" onClick={onClose} aria-label="Close rental form">
            <X size={20} />
          </button>
        </div>

        <form className="space-y-5 p-4 sm:p-5" onSubmit={handleSubmit}>
          {error ? <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

          <section className="space-y-4">
            <h4 className="text-sm font-semibold text-ink">Rental property</h4>
            <label className="block">
              <span className="text-sm font-medium text-ink">Select an existing property</span>
              <select required className="mt-1 w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm" value={form.property_id} onChange={(event) => updateField('property_id', event.target.value)}>
                <option value="">Select a property</option>
                {properties.map((property) => (
                  <option key={property.id} value={property.id}>
                    {property.title} — {property.location}
                  </option>
                ))}
              </select>
            </label>
          </section>

          <section className="space-y-4 border-t border-line pt-5">
            <h4 className="text-sm font-semibold text-ink">Tenant and lease</h4>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="text-sm font-medium text-ink">Tenant / client</span>
                <select required className="mt-1 w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm" value={form.client_id} onChange={(event) => updateField('client_id', event.target.value)}>
                  <option value="">Select a client</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.first_name} {client.last_name}{client.email ? ` — ${client.email}` : ''}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-medium text-ink">Rental amount</span>
                <input required min="0.01" step="0.01" type="number" className="mt-1 w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm" value={form.rental_amount} onChange={(event) => updateField('rental_amount', event.target.value)} />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-ink">Rental frequency</span>
                <select className="mt-1 w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm capitalize" value={form.rental_frequency} onChange={(event) => updateField('rental_frequency', event.target.value)}>
                  {frequencies.map((frequency) => <option key={frequency} value={frequency}>Yearly</option>)}
                  {!frequencies.includes(form.rental_frequency) ? <option value={form.rental_frequency} disabled>{frequencyLabel(form.rental_frequency)} (existing)</option> : null}
                </select>
              </label>
              {mode === 'edit' ? <label className="block">
                <span className="text-sm font-medium text-ink">Status</span>
                <select className="mt-1 w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm capitalize" value={form.status} onChange={(event) => updateField('status', event.target.value)}>
                  {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
                </select>
              </label> : null}
              <label className="block">
                <span className="text-sm font-medium text-ink">Lease start date</span>
                <input required type="date" className="mt-1 w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm" value={form.lease_start_date} onChange={(event) => updateField('lease_start_date', event.target.value)} />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-ink">Lease end date</span>
                <input required min={form.lease_start_date || undefined} type="date" className="mt-1 w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm" value={form.lease_end_date} onChange={(event) => updateField('lease_end_date', event.target.value)} />
              </label>
            </div>
            <label className="block">
              <span className="text-sm font-medium text-ink">Agreement notes</span>
              <textarea className="mt-1 min-h-20 w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm" value={form.notes} onChange={(event) => updateField('notes', event.target.value)} />
            </label>
          </section>

          <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <button type="button" className="rounded-md border border-line px-4 py-2 text-sm font-medium text-muted hover:bg-canvas" onClick={onClose}>Cancel</button>
            <button disabled={submitting} type="submit" className="inline-flex items-center justify-center gap-2 rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">
              {submitting ? <Loader2 size={16} className="animate-spin" /> : null}
              {submitting ? (mode === 'create' ? 'Creating...' : 'Saving...') : (mode === 'create' ? 'Create rental' : 'Save changes')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function ExistingLandlordModal({ clients, properties, onClose, onSubmit, onCreateClient, submitting, error }) {
  const [form, setForm] = useState({ property_id: '', landlord_client_id: '', active_since: new Date().toISOString().slice(0, 10) })
  const [createClientOpen, setCreateClientOpen] = useState(false)
  const [newClient, setNewClient] = useState({ first_name: '', last_name: '', email: '', phone: '' })
  const [clientSubmitting, setClientSubmitting] = useState(false)
  const [clientError, setClientError] = useState('')

  function submit(event) {
    event.preventDefault()
    onSubmit({ ...form, property_id: Number(form.property_id), landlord_client_id: Number(form.landlord_client_id) })
  }

  async function createClient(event) {
    event.preventDefault()
    setClientSubmitting(true)
    setClientError('')
    try {
      const client = await onCreateClient(newClient)
      setForm((current) => ({ ...current, landlord_client_id: String(client.id) }))
      setCreateClientOpen(false)
    } catch (createError) {
      setClientError(createError.message || 'Unable to create this client.')
    } finally {
      setClientSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/50 px-0 py-0 backdrop-blur-sm sm:px-4 sm:py-6">
      <div className="mx-auto min-h-screen w-full max-w-xl border border-line bg-panel shadow-2xl sm:min-h-0 sm:rounded-lg">
        <div className="flex items-center justify-between border-b border-line px-4 py-4 sm:px-5"><div><h3 className="text-lg font-semibold text-ink">Add resident</h3><p className="text-sm text-muted">Register a property for service charge management without creating a tenancy.</p></div><button type="button" onClick={onClose} aria-label="Close resident form" className="rounded-md p-2 text-muted hover:bg-canvas"><X size={20} /></button></div>
        <form onSubmit={submit} className="space-y-5 p-4 sm:p-5">
          {error ? <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
          <label className="block"><span className="text-sm font-medium text-ink">Property</span><select required value={form.property_id} onChange={(event) => setForm((current) => ({ ...current, property_id: event.target.value }))} className="mt-1 w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm"><option value="">Select a property</option>{properties.map((property) => <option key={property.id} value={property.id}>{property.title} · {property.location}</option>)}</select></label>
          <div><label className="block"><span className="text-sm font-medium text-ink">Resident</span><select required value={form.landlord_client_id} onChange={(event) => setForm((current) => ({ ...current, landlord_client_id: event.target.value }))} className="mt-1 w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm"><option value="">Select a resident account</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.first_name} {client.last_name}{client.email ? ` · ${client.email}` : ''}</option>)}</select></label><button type="button" onClick={() => { setCreateClientOpen((open) => !open); setClientError('') }} className="mt-2 text-sm font-semibold text-brand">{createClientOpen ? 'Cancel resident creation' : '+ Create resident'}</button></div>
          {createClientOpen ? <form onSubmit={createClient} className="space-y-3 rounded-md border border-line bg-canvas p-4"><p className="text-sm font-semibold text-ink">New resident account</p><div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">First name<input required maxLength={100} value={newClient.first_name} onChange={(event) => setNewClient((current) => ({ ...current, first_name: event.target.value }))} className="mt-1 w-full rounded-md border border-line bg-panel px-3 py-2" /></label><label className="text-sm">Last name<input required maxLength={100} value={newClient.last_name} onChange={(event) => setNewClient((current) => ({ ...current, last_name: event.target.value }))} className="mt-1 w-full rounded-md border border-line bg-panel px-3 py-2" /></label><label className="text-sm">Email<input type="email" value={newClient.email} onChange={(event) => setNewClient((current) => ({ ...current, email: event.target.value }))} className="mt-1 w-full rounded-md border border-line bg-panel px-3 py-2" /></label><label className="text-sm">Phone<input value={newClient.phone} onChange={(event) => setNewClient((current) => ({ ...current, phone: event.target.value }))} className="mt-1 w-full rounded-md border border-line bg-panel px-3 py-2" /></label></div>{clientError ? <p role="alert" className="text-sm text-red-700">{clientError}</p> : null}<button disabled={clientSubmitting} className="rounded-md bg-brand px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">{clientSubmitting ? 'Creating...' : 'Create and select resident'}</button></form> : null}
          <label className="block"><span className="text-sm font-medium text-ink">Active Property Since</span><input required type="date" value={form.active_since} onChange={(event) => setForm((current) => ({ ...current, active_since: event.target.value }))} className="mt-1 w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm" /></label>
          <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end"><button type="button" onClick={onClose} className="rounded-md border border-line px-4 py-2 text-sm font-medium text-muted">Cancel</button><button disabled={submitting} className="inline-flex items-center justify-center gap-2 rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{submitting ? <Loader2 size={16} className="animate-spin" /> : null}{submitting ? 'Registering…' : 'Register property'}</button></div>
        </form>
      </div>
    </div>
  )
}

function rentalToForm(rental) {
  return {
    property_id: rental.rental_property?.property_id ? String(rental.rental_property.property_id) : '',
    property_name: rental.rental_property?.name || '',
    property_location: rental.rental_property?.location || '',
    property_description: rental.rental_property?.description || '',
    client_id: rental.client?.id ? String(rental.client.id) : '',
    rental_amount: String(rental.rental_amount ?? ''),
    rental_frequency: rental.rental_frequency || 'annually',
    lease_start_date: rental.lease_start_date || '',
    lease_end_date: rental.lease_end_date || '',
    status: statuses.includes(rental.status) ? rental.status : 'active',
    notes: rental.notes || '',
  }
}

export function RentalsPage() {
  const { tenantManagementEnabled } = useOutletContext()
  const { user } = useAuth()
  const canManage = canManageRentals(user)
  const [searchParams, setSearchParams] = useSearchParams()
  const [rentals, setRentals] = useState([])
  const [residentProperties, setResidentProperties] = useState([])
  const [clients, setClients] = useState([])
  const [properties, setProperties] = useState([])
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [existingLandlordOpen, setExistingLandlordOpen] = useState(false)
  const [editingRental, setEditingRental] = useState(null)
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [existingLandlordSubmitting, setExistingLandlordSubmitting] = useState(false)
  const [existingLandlordError, setExistingLandlordError] = useState('')
  const [pageSuccess, setPageSuccess] = useState('')
  const saveInProgress = useRef(false)

  const loadRentals = useCallback(async () => {
    if (!tenantManagementEnabled) {
      setRentals([])
      setLoading(false)
      return
    }
    setLoading(true)
    setPageError('')

    try {
      const response = await api.get('/rentals', {
        params: {
          search: search.trim() || undefined,
          status: status || undefined,
          per_page: 15,
          page,
        },
      })
      setRentals(response.data.data)
      setMeta(response.data.meta)
    } catch (error) {
      setPageError(getApiError(error, 'Unable to load rentals.'))
    } finally {
      setLoading(false)
    }
  }, [page, search, status, tenantManagementEnabled])

  useEffect(() => {
    const timer = window.setTimeout(loadRentals, 250)
    return () => window.clearTimeout(timer)
  }, [loadRentals])

  useEffect(() => {
    if (!canManage) return

    let active = true
    api.get('/rentals/form-options')
      .then((response) => {
        if (active) {
          setClients(response.data.data.clients)
          setProperties(response.data.data.properties)
        }
      })
      .catch((error) => {
        if (active) setPageError(getApiError(error, 'Unable to load rental form options.'))
      })

    return () => { active = false }
  }, [canManage])

  useEffect(() => {
    let active = true
    api.get('/rentals/service-charge-properties')
      .then((response) => {
        if (active) setResidentProperties(response.data.data.rental_properties || [])
      })
      .catch((error) => {
        if (active) setPageError(getApiError(error, 'Unable to load residents.'))
      })
    return () => { active = false }
  }, [pageSuccess])

  useEffect(() => {
    if (!tenantManagementEnabled) return
    const editId = searchParams.get('edit')
    if (!editId) return

    api.get(`/rentals/${editId}`)
      .then((response) => {
        setEditingRental(response.data.data.rental)
        setFormError('')
        setFormOpen(true)
      })
      .catch((error) => setPageError(getApiError(error, 'Unable to load the rental for editing.')))
      .finally(() => setSearchParams({}, { replace: true }))
  }, [searchParams, setSearchParams, tenantManagementEnabled])

  function openCreateForm() {
    setEditingRental(null)
    setFormError('')
    setFormOpen(true)
  }

  async function registerExistingLandlord(data) {
    setExistingLandlordSubmitting(true)
    setExistingLandlordError('')
    try {
      await api.post('/rentals/service-charge-properties', data)
      setExistingLandlordOpen(false)
      setPageSuccess('Resident and property registered for service charge management.')
    } catch (error) {
      setExistingLandlordError(getApiError(error, 'Unable to register this property.'))
    } finally {
      setExistingLandlordSubmitting(false)
    }
  }

  async function createLandlordClient(data) {
    try {
      const response = await api.post('/clients', data)
      const client = response.data.data.client
      setClients((current) => [...current, client])
      return client
    } catch (error) {
      throw new Error(getApiError(error, 'Unable to create this client.'), { cause: error })
    }
  }

  function openEditForm(rental) {
    setEditingRental(rental)
    setFormError('')
    setFormOpen(true)
  }

  async function saveRental(data) {
    if (saveInProgress.current) return

    saveInProgress.current = true
    setSubmitting(true)
    setFormError('')

    try {
      if (editingRental) {
        await api.put(`/rentals/${editingRental.id}`, data)
      } else {
        await api.post('/rentals', data)
      }

      setFormOpen(false)
      setEditingRental(null)
      await loadRentals()
    } catch (error) {
      setFormError(getApiError(error, 'Unable to save the rental.'))
    } finally {
      saveInProgress.current = false
      setSubmitting(false)
    }
  }

  async function deleteRental(rental) {
    if (!window.confirm(`Delete the rental agreement for ${rental.client?.full_name || 'this client'}?`)) return

    try {
      await api.delete(`/rentals/${rental.id}`)
      await loadRentals()
    } catch (error) {
      setPageError(getApiError(error, 'Unable to delete the rental.'))
    }
  }

  function updateSearch(value) {
    setSearch(value)
    setPage(1)
  }

  function updateStatus(value) {
    setStatus(value)
    setPage(1)
  }

  const residents = Object.values(residentProperties.reduce((groups, rentalProperty) => {
    const resident = rentalProperty.landlord
    if (!resident) return groups
    const key = resident.id
    if (!groups[key]) groups[key] = { ...resident, properties: [] }
    groups[key].properties.push(rentalProperty)
    return groups
  }, {}))
  const visibleResidents = residents.filter((resident) => {
    const query = search.trim().toLowerCase()
    return !query || `${resident.first_name} ${resident.last_name} ${resident.email || ''} ${resident.properties.map((property) => property.name || property.property?.title || '').join(' ')}`.toLowerCase().includes(query)
  })

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-brand">{tenantManagementEnabled ? 'Manage Residents' : 'Residents'}</p>
          <p className="mt-1 text-sm text-muted">{tenantManagementEnabled ? 'Manage Homeowners & Tenants.' : 'Manage residents and their properties for service charge management.'}</p>
        </div>
        {canManage ? <div className="flex flex-col gap-2 sm:flex-row">{tenantManagementEnabled ? <button type="button" onClick={openCreateForm} className="inline-flex items-center justify-center gap-2 rounded-md bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-sm"><Plus size={17} />Add Rental</button> : null}<button type="button" onClick={() => setExistingLandlordOpen(true)} className="inline-flex items-center justify-center gap-2 rounded-md border border-line bg-panel px-4 py-2.5 text-sm font-semibold text-ink"><Plus size={17} />Add Resident</button></div> : null}
      </div>

      {tenantManagementEnabled ? <>
      <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
        <label className="relative block">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="w-full rounded-md border border-line bg-panel py-2.5 pl-10 pr-3 text-sm" placeholder="Search property, tenant, email, or phone" value={search} onChange={(event) => updateSearch(event.target.value)} />
        </label>
        <select aria-label="Filter by rental status" className="rounded-md border border-line bg-panel px-3 py-2.5 text-sm capitalize" value={status} onChange={(event) => updateStatus(event.target.value)}>
          <option value="">All statuses</option>
          {statuses.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
      </div>

      {pageError ? <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{pageError}</p> : null}
      {pageSuccess ? <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{pageSuccess}</p> : null}

      {loading ? (
        <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-muted"><Loader2 size={18} className="animate-spin" />Loading rentals</div>
      ) : rentals.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line bg-panel px-5 py-12 text-center">
          <Building2 size={28} className="mx-auto text-muted" />
          <h3 className="mt-3 font-semibold text-ink">No rentals found</h3>
          <p className="mt-1 text-sm text-muted">{search || status ? 'Try changing the search or status filter.' : 'Add a rental agreement to get started.'}</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-line bg-panel">
          <div className="hidden items-center gap-4 border-b border-line bg-canvas px-4 py-3 text-xs font-semibold uppercase text-muted lg:flex">
            <span className="min-w-0 flex-[2]">Property / tenant</span>
            <span className="min-w-0 flex-[1.4]">Lease term</span>
            <span className="min-w-0 flex-1">Rent</span>
            <span className="w-24">Status</span>
            <span className="w-52 text-right">Actions</span>
          </div>
          {rentals.map((rental) => (
            <article key={rental.id} className="mb-2 flex flex-col gap-3 border-b border-line bg-white px-4 py-3 odd:bg-white even:bg-[#f8faf7] last:border-b-0 hover:bg-canvas/70 lg:mb-0 lg:flex-row lg:items-center lg:gap-4">
              <Link to={`/rentals/${rental.id}`} className="flex min-w-0 flex-[2] items-start gap-2.5">
                <Building2 size={17} className="mt-0.5 shrink-0 text-brand" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-ink">{rental.rental_property?.name || rental.rental_property?.property?.title || 'Rental property'}</span>
                  <span className="mt-0.5 block truncate text-sm text-muted">{rental.client?.full_name || 'Unknown client'}</span>
                </span>
              </Link>
              <div className="min-w-0 flex-[1.4] pl-[27px] text-sm text-muted sm:pl-0">
                <span className="lg:hidden">Lease · </span>{formatDate(rental.lease_start_date)} – {formatDate(rental.lease_end_date)}
              </div>
              <div className="min-w-0 flex-1 pl-[27px] text-sm font-semibold text-ink sm:pl-0">
                <span>{formatMoney(rental.rental_amount)}</span>
                <span className="ml-1 text-xs font-normal capitalize text-muted">/ {frequencyLabel(rental.rental_frequency)}</span>
              </div>
              <div className="pl-[27px] sm:pl-0 lg:w-24"><StatusBadge status={rental.status} /></div>
              <div className="flex flex-wrap gap-2 pl-[27px] sm:pl-0 lg:w-52 lg:justify-end">
                <Link to={`/rentals/${rental.id}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-canvas"><Eye size={14} />Details</Link>
                {canManage ? (
                  <>
                    <button type="button" onClick={() => openEditForm(rental)} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-canvas"><Edit3 size={14} />Edit</button>
                    <button type="button" onClick={() => deleteRental(rental)} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"><Trash2 size={14} />Delete</button>
                  </>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}

      {!loading && meta.last_page > 1 ? (
        <div className="flex flex-col gap-3 rounded-lg border border-line bg-panel px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted">Page {meta.current_page} of {meta.last_page} · {meta.total} rentals</p>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="inline-flex min-h-11 items-center justify-center gap-1 rounded-md border border-line px-3 py-2 text-sm disabled:opacity-50"><ChevronLeft size={16} />Previous</button>
            <button type="button" disabled={page >= meta.last_page} onClick={() => setPage((current) => current + 1)} className="inline-flex min-h-11 items-center justify-center gap-1 rounded-md border border-line px-3 py-2 text-sm disabled:opacity-50">Next<ChevronRight size={16} /></button>
          </div>
        </div>
      ) : null}
      {visibleResidents.length ? <section className="overflow-hidden rounded-xl border border-line bg-panel shadow-sm"><div className="border-b border-line px-4 py-3"><h3 className="font-semibold text-ink">Residents and service-charge properties</h3><p className="mt-1 text-sm text-muted">Residents registered without a rental agreement, including their active dates.</p></div><div className="hidden overflow-x-auto md:block"><table className="min-w-full text-left text-sm"><thead className="bg-canvas text-xs font-semibold uppercase tracking-wide text-muted"><tr><th className="px-4 py-3">Resident</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Property</th><th className="px-4 py-3">Active since</th></tr></thead><tbody className="divide-y divide-line">{visibleResidents.map((resident) => resident.properties.map((property, index) => <tr key={`${resident.id}-${property.id}`} className="hover:bg-canvas/60"><td className="px-4 py-3 font-medium text-ink">{index === 0 ? `${resident.first_name} ${resident.last_name}` : ''}</td><td className="px-4 py-3 text-muted">{index === 0 ? resident.email || '—' : ''}</td><td className="px-4 py-3 text-ink">{property.name || property.property?.title || 'Property'}</td><td className="whitespace-nowrap px-4 py-3 text-muted">{formatDate(property.active_since)}</td></tr>))}</tbody></table></div><div className="divide-y divide-line md:hidden">{visibleResidents.map((resident) => resident.properties.map((property) => <article key={`${resident.id}-${property.id}`} className="space-y-2 p-4"><div><h4 className="text-sm font-semibold text-ink">{resident.first_name} {resident.last_name}</h4><p className="mt-0.5 text-xs text-muted">{resident.email || resident.phone || 'Resident'}</p></div><div className="grid grid-cols-2 gap-2 border-t border-line pt-2 text-xs"><div><p className="font-medium uppercase tracking-wide text-muted">Property</p><p className="mt-1 font-medium text-ink">{property.name || property.property?.title || 'Property'}</p></div><div><p className="font-medium uppercase tracking-wide text-muted">Active since</p><p className="mt-1 font-medium text-ink">{formatDate(property.active_since)}</p></div></div></article>))}</div></section> : null}
      </> : <>
        <label className="relative block">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="w-full rounded-md border border-line bg-panel py-2.5 pl-10 pr-3 text-sm" placeholder="Search residents or properties" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        {pageError ? <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{pageError}</p> : null}
        {pageSuccess ? <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{pageSuccess}</p> : null}
        {visibleResidents.length ? <div className="overflow-hidden rounded-xl border border-line bg-panel shadow-sm"><div className="hidden overflow-x-auto md:block"><table className="min-w-full text-left text-sm"><thead className="bg-canvas text-xs font-semibold uppercase tracking-wide text-muted"><tr><th className="px-4 py-3">Resident</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Properties</th><th className="px-4 py-3">Active since</th></tr></thead><tbody className="divide-y divide-line">{visibleResidents.map((resident) => resident.properties.map((property, index) => <tr key={`${resident.id}-${property.id}`} className="align-top hover:bg-canvas/60"><td className="px-4 py-3 font-medium text-ink">{index === 0 ? `${resident.first_name} ${resident.last_name}` : ''}</td><td className="px-4 py-3 text-muted">{index === 0 ? resident.email || '—' : ''}</td><td className="px-4 py-3 text-muted">{index === 0 ? resident.phone || '—' : ''}</td><td className="px-4 py-3 text-ink">{property.name || property.property?.title || 'Property'}</td><td className="whitespace-nowrap px-4 py-3 text-muted">{formatDate(property.active_since)}</td></tr>))}</tbody></table></div><div className="divide-y divide-line md:hidden">{visibleResidents.map((resident) => resident.properties.map((property) => <article key={`${resident.id}-${property.id}`} className="space-y-2 p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="truncate text-sm font-semibold text-ink">{resident.first_name} {resident.last_name}</h3><p className="mt-0.5 truncate text-xs text-muted">{resident.email || resident.phone || 'Resident'}</p></div><Building2 size={17} className="shrink-0 text-brand" /></div><div className="grid grid-cols-2 gap-2 border-t border-line pt-2 text-xs"><div className="min-w-0"><p className="font-medium uppercase tracking-wide text-muted">Property</p><p className="mt-1 truncate font-medium text-ink">{property.name || property.property?.title || 'Property'}</p></div><div><p className="font-medium uppercase tracking-wide text-muted">Active since</p><p className="mt-1 font-medium text-ink">{formatDate(property.active_since)}</p></div></div></article>))}</div></div> : <div className="rounded-lg border border-dashed border-line bg-panel px-5 py-12 text-center"><Building2 size={28} className="mx-auto text-muted" /><h3 className="mt-3 font-semibold text-ink">No residents registered</h3><p className="mt-1 text-sm text-muted">Add a resident and link their property for service charge management.</p></div>}
      </>}

      {formOpen ? (
        <RentalFormModal
          key={editingRental?.id || 'new-rental'}
          initialValues={editingRental ? rentalToForm(editingRental) : emptyForm}
          mode={editingRental ? 'edit' : 'create'}
          clients={clients}
          properties={properties}
          onClose={() => setFormOpen(false)}
          onSubmit={saveRental}
          submitting={submitting}
          error={formError}
        />
      ) : null}
      {existingLandlordOpen ? <ExistingLandlordModal clients={clients} properties={properties} onClose={() => setExistingLandlordOpen(false)} onSubmit={registerExistingLandlord} onCreateClient={createLandlordClient} submitting={existingLandlordSubmitting} error={existingLandlordError} /> : null}
    </section>
  )
}
