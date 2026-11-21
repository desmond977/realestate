import { useCallback, useEffect, useMemo, useState } from 'react'
import { Building2, CheckCircle2, CircleDollarSign, Clock3, Loader2, TrendingUp, Upload, Wallet, XCircle } from 'lucide-react'
import { formatMoney } from '../../utils/formatters'
import { paymentProofSubmissionsApi, rentalPaymentsApi, serviceChargesApi } from '../../services/clientApi'
import { useLocation } from 'react-router-dom'

function Status({ value }) {
  const style = {
    paid: 'bg-emerald-50 text-emerald-800',
    partial: 'bg-amber-50 text-amber-800',
    non_payment: 'bg-red-50 text-red-800',
    unpaid_pending: 'bg-blue-50 text-blue-800',
  }[value] || 'bg-canvas text-muted'
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${style}`}>{value?.replaceAll('_', ' ')}</span>
}

function formatDate(value) {
  return value ? new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString() : '—'
}

function formatBillingMonth(value) {
  return value
    ? new Date(`${value}-01T00:00:00`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : '—'
}

export function ClientServiceChargesPage() {
  const location = useLocation()
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7))
  const [charges, setCharges] = useState([])
  const [options, setOptions] = useState([])
  const [submissions, setSubmissions] = useState([])
  const [summary, setSummary] = useState({ collections: 0, outstanding: 0, total_outstanding: 0 })
  const [selectedId, setSelectedId] = useState('')
  const [paidAt, setPaidAt] = useState(() => new Date().toISOString().slice(0, 10))
  const [reference, setReference] = useState('')
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [receipt, setReceipt] = useState(null)
  const [paystackEnabled, setPaystackEnabled] = useState(false)
  const [onlineChargeId, setOnlineChargeId] = useState('')
  const [onlineSubmitting, setOnlineSubmitting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const chargesResponse = await serviceChargesApi.list(month)
      setCharges(chargesResponse.data.data.charges || [])
      setSummary({
        collections: chargesResponse.data.data.collections || 0,
        outstanding: chargesResponse.data.data.outstanding || 0,
        total_outstanding: chargesResponse.data.data.total_outstanding || 0,
      })
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load your service charges.')
    } finally {
      setLoading(false)
    }

    const [optionsResult, submissionsResult, paystackResult] = await Promise.allSettled([
      paymentProofSubmissionsApi.options(),
      paymentProofSubmissionsApi.list(1),
      rentalPaymentsApi.paystackAvailability(),
    ])
    if (optionsResult.status === 'fulfilled') setOptions(optionsResult.value.data.data.service_charges || [])
    if (submissionsResult.status === 'fulfilled') setSubmissions((submissionsResult.value.data.data || []).filter((submission) => submission.payment_category === 'service_charge'))
    if (paystackResult.status === 'fulfilled') setPaystackEnabled(Boolean(paystackResult.value.data.data?.enabled))
  }, [month])

  useEffect(() => {
    const reference = new URLSearchParams(location.search).get('paystack_reference')
    if (!reference) return
    let active = true
    rentalPaymentsApi.paystackStatus(reference).then((response) => {
      if (!active) return
      const data = response.data.data
      setSuccess(data.status === 'paid'
        ? `Paystack payment confirmed. Receipt ${data.receipt?.receipt_number || 'issued'}.`
        : data.status === 'failed' ? 'Paystack payment was not completed; your balance is unchanged.'
          : data.status === 'review' ? 'Payment needs admin review before your balance changes.'
            : 'Payment is processing. Your balance will update after confirmation.')
      if (data.status === 'paid') load()
    }).catch(() => active && setError('Unable to check the Paystack payment status.'))
      .finally(() => active && window.history.replaceState({}, '', location.pathname))
    return () => { active = false }
  }, [location.pathname, location.search, load])

  useEffect(() => {
    const timer = window.setTimeout(() => load(), 0)
    return () => window.clearTimeout(timer)
  }, [load])

  const availableById = useMemo(() => new Map(options.map((charge) => [String(charge.id), charge.available_amount])), [options])
  const selected = options.find((charge) => String(charge.id) === selectedId)
  const eligible = options.filter((charge) => Number(charge.available_amount) > 0)
  const monthSubmissions = submissions.filter((submission) => submission.service_charge?.billing_month === month)

  function chooseCharge(id) {
    setSelectedId(id)
  }

  async function submit(event) {
    event.preventDefault()
    if (!selected || !file) return
    setSubmitting(true)
    setError('')
    setSuccess('')
    const payload = new FormData()
    payload.append('payment_category', 'service_charge')
    payload.append('service_charge_id', selected.id)
    payload.append('amount', String(selected.available_amount))
    payload.append('paid_at', paidAt)
    payload.append('transaction_reference', reference.trim())
    payload.append('proof_of_payment', file)
    try {
      const response = await paymentProofSubmissionsApi.submit(payload)
      setSuccess(response.data.message || 'Proof submitted for review.')
      setSelectedId('')
      setReference('')
      setFile(null)
      await load()
    } catch (requestError) {
      const validationErrors = requestError.response?.data?.errors
      setError(validationErrors ? Object.values(validationErrors).flat().join(' ') : requestError.response?.data?.message || 'Payment proof could not be submitted.')
    } finally {
      setSubmitting(false)
    }
  }

  function chooseOnlineCharge(id) {
    setOnlineChargeId(id)
  }

  async function payWithPaystack(event) {
    event.preventDefault()
    setOnlineSubmitting(true)
    setError('')
    try {
      const response = await rentalPaymentsApi.startPaystackCheckout({ category: 'service_charge', target_id: onlineChargeId, amount: availableById.get(String(onlineChargeId)) })
      window.location.assign(response.data.data.checkout_url)
    } catch (requestError) {
      const validationErrors = requestError.response?.data?.errors
      const errorMessage = validationErrors ? Object.values(validationErrors).flat().join(' ') : requestError.response?.data?.message || 'Unable to start Paystack checkout.'
      if (errorMessage.includes('A previous Paystack payment was confirmed.')) {
        await load()
        setOnlineChargeId('')
        setSuccess(errorMessage)
        setError('')
      } else {
        setError(errorMessage)
      }
      setOnlineSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        
        <label className="grid gap-1 text-sm font-medium text-ink">Billing month<input aria-label="Billing month" type="month" value={month} onChange={(event) => setMonth(event.target.value)} className="rounded-md border border-line bg-white px-3 py-2" /></label>
      </header>
      {error ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p> : null}
      {success ? <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</p> : null}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{[{ label: 'Charges due', value: summary.total_outstanding, Icon: CircleDollarSign }, { label: 'Confirmed paid', value: summary.collections, Icon: TrendingUp }, { label: 'Outstanding', value: summary.outstanding, Icon: Wallet, featured: true }].map(({ label, value, Icon, featured }) => <article key={label} className={`min-w-0 rounded-2xl border p-4 shadow-sm sm:p-5 ${featured ? 'col-span-2 border-brand bg-brand text-white sm:col-span-1' : 'border-line bg-white text-ink'}`}><div className="flex items-center justify-between gap-2"><p className={`text-[11px] font-semibold uppercase tracking-wider sm:text-xs ${featured ? 'text-white/75' : 'text-muted'}`}>{label}</p><span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${featured ? 'bg-white/15 text-white' : 'bg-brand/10 text-brand'}`}><Icon size={17} /></span></div><p className={`mt-3 truncate text-lg font-bold tabular-nums sm:text-2xl ${featured ? 'text-white' : 'text-ink'}`}>{formatMoney(value)}</p>{featured ? <p className="mt-1 text-xs text-white/75">Balance remaining</p> : null}</article>)}</div>
      {paystackEnabled && eligible.length ? (
        <section className="rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand">Secure online payment</p>
            
          </div>
          <form onSubmit={payWithPaystack} className="mt-4 grid w-full max-w-[200px] min-w-0 gap-3 sm:max-w-none sm:grid-cols-[1fr_220px_auto] sm:items-end">
            <label className="grid min-w-0 gap-1.5 text-sm font-medium">Service charge<select required value={onlineChargeId} onChange={(event) => chooseOnlineCharge(event.target.value)} className="h-11 w-full min-w-0 rounded-lg border border-line px-3 py-2"><option value="">Select charge</option>{eligible.map((charge) => <option key={charge.id} value={charge.id}>{charge.category || 'Service charge'} · {charge.property_name || 'Property'} · {formatBillingMonth(charge.billing_month)} · {formatMoney(charge.available_amount)} due</option>)}</select></label>
            <label className="grid min-w-0 gap-1.5 text-sm font-medium">Amount (NGN)<input readOnly required type="number" min="1" max={availableById.get(String(onlineChargeId)) || undefined} step="0.01" value={availableById.get(String(onlineChargeId)) || ''} className="h-11 w-full min-w-0 cursor-not-allowed rounded-lg border border-line bg-canvas px-3 py-2 text-ink" /></label>
            <button disabled={onlineSubmitting || !onlineChargeId} className="inline-flex min-h-12 w-full max-w-[200px] items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-11 sm:w-fit sm:rounded-lg sm:py-2">{onlineSubmitting ? <Loader2 size={16} className="animate-spin" /> : <Wallet size={16} />}{onlineSubmitting ? 'Preparing…' : 'Pay with Paystack'}</button>
          </form>
        </section>
      ) : null}
      <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-line px-4 py-4 sm:px-5"><div><p className="text-xs font-medium uppercase tracking-wide text-brand">Payment activity</p><h2 className="mt-0.5 font-semibold text-ink">Charges for {formatBillingMonth(month)}</h2></div>{charges.length ? <span className="rounded-full bg-canvas px-2.5 py-1 text-xs font-medium text-muted">{charges.length} {charges.length === 1 ? 'charge' : 'charges'}</span> : null}</div>
        {loading ? <div className="p-8 text-sm text-muted"><Loader2 className="mr-2 inline animate-spin" size={16} />Loading charges</div> : charges.length === 0 ? <p className="p-8 text-sm text-muted">No service charge records for this month.</p> : <>
          <div className="divide-y divide-line md:hidden">{charges.map((charge) => <article key={charge.id} className="p-4"><div className="flex min-w-0 items-start justify-between gap-3"><div className="flex min-w-0 items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand"><Building2 size={18} /></span><div className="min-w-0"><h3 className="truncate text-sm font-semibold text-ink">{charge.category?.name || 'Service charge'}</h3><p className="mt-1 text-xs text-muted">{charge.rental_property?.name || 'Property'} · {formatBillingMonth(charge.billing_month)}</p></div></div><Status value={charge.status} /></div><div className="mt-4 grid grid-cols-3 gap-2"><div className="min-w-0 rounded-xl bg-canvas p-2.5"><p className="text-[10px] font-medium uppercase tracking-wide text-muted">Due</p><p className="mt-1 truncate text-xs font-semibold tabular-nums text-ink">{formatMoney(charge.amount_due)}</p></div><div className="min-w-0 rounded-xl bg-canvas p-2.5"><p className="text-[10px] font-medium uppercase tracking-wide text-muted">Paid</p><p className="mt-1 truncate text-xs font-semibold tabular-nums text-ink">{formatMoney(charge.amount_paid)}</p></div><div className="min-w-0 rounded-xl bg-brand/5 p-2.5"><p className="text-[10px] font-medium uppercase tracking-wide text-brand">Balance</p><p className="mt-1 truncate text-xs font-semibold tabular-nums text-brand">{formatMoney(charge.balance)}</p></div></div><div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line pt-3 text-xs"><span className="font-medium text-muted">Receipts</span>{charge.payments?.length ? charge.payments.map((payment) => <span key={payment.id} className="text-muted">{payment.receipt ? <button type="button" onClick={() => setReceipt(payment.receipt)} className="font-semibold text-brand hover:underline">View {payment.receipt.receipt_number}</button> : <span className="font-medium text-ink">{formatMoney(payment.amount)} paid</span>} · {payment.paid_date}</span>) : <span className="text-muted">No confirmed payments</span>}{Number(availableById.get(String(charge.id)) || 0) > 0 ? <button type="button" onClick={() => chooseCharge(String(charge.id))} className="ml-auto rounded-md bg-brand px-3 py-2 text-xs font-semibold text-white">Submit proof</button> : null}</div></article>)}</div>
          <div className="hidden overflow-x-auto md:block"><table className="min-w-full divide-y divide-line text-sm"><thead className="bg-canvas text-left text-xs uppercase text-muted"><tr><th className="px-4 py-3">Charge / period</th><th className="px-4 py-3">Due</th><th className="px-4 py-3">Paid</th><th className="px-4 py-3">Balance</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Receipts</th><th className="px-4 py-3"></th></tr></thead><tbody className="divide-y divide-line">{charges.map((charge) => <tr key={charge.id} className="align-top"><td className="px-4 py-3"><p className="font-medium text-ink">{charge.category?.name || 'Service charge'} · {charge.rental_property?.name || 'Property'}</p><p className="text-xs text-muted">{formatBillingMonth(charge.billing_month)}</p></td><td className="px-4 py-3">{formatMoney(charge.amount_due)}</td><td className="px-4 py-3">{formatMoney(charge.amount_paid)}</td><td className="px-4 py-3">{formatMoney(charge.balance)}</td><td className="px-4 py-3"><Status value={charge.status} /></td><td className="px-4 py-3">{charge.payments?.length ? charge.payments.map((payment) => <div key={payment.id} className="mb-1">{payment.receipt ? <button type="button" onClick={() => setReceipt(payment.receipt)} className="font-medium text-brand hover:underline">View {payment.receipt.receipt_number}</button> : <span>{formatMoney(payment.amount)} paid</span>} · {payment.paid_date}</div>) : <span className="text-muted">—</span>}</td><td className="px-4 py-3">{Number(availableById.get(String(charge.id)) || 0) > 0 ? <button type="button" onClick={() => chooseCharge(String(charge.id))} className="whitespace-nowrap rounded-md bg-brand px-3 py-2 text-xs font-semibold text-white">Submit proof</button> : null}</td></tr>)}</tbody></table></div>
        </>}
      </section>
      {selected ? (
        <section className="w-full min-w-0 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
          <h2 className="font-semibold text-ink">Submit service charge proof</h2>
          <p className="mt-1 text-sm text-muted">Choose any outstanding service charge. Your balance changes only after approval.</p>
          <form onSubmit={submit} className="mt-4 grid w-full max-w-[200px] min-w-0 grid-cols-1 gap-4 sm:max-w-none sm:grid-cols-2">
            <label className="grid min-w-0 gap-1.5 text-sm font-medium">
              Service charge
              <select required value={selectedId} onChange={(event) => chooseCharge(event.target.value)} className="h-11 w-full min-w-0 rounded-lg border border-line bg-white px-3 py-2 text-sm">
                <option value="">Select a service charge</option>
                {eligible.map((charge) => (
                  <option key={charge.id} value={charge.id}>
                    {charge.category || 'Service charge'} · {charge.property_name || 'Property'} · {formatBillingMonth(charge.billing_month)} · Remaining {formatMoney(charge.available_amount)}
                  </option>
                ))}
              </select>
            </label>
            {selected ? (
              <div className="flex min-w-0 flex-col justify-between gap-2 rounded-md border border-line bg-canvas px-3 py-2.5 sm:col-span-2 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{selected.category || 'Service Charge'}</p>
                  <p className="mt-0.5 truncate text-xs text-muted">{selected.property_name || 'Property'} · {formatBillingMonth(selected.billing_month)}</p>
                </div>
                <div className="shrink-0 sm:text-right">
                  <p className="text-xs text-muted">Remaining</p>
                  <p className="text-sm font-semibold tabular-nums text-ink">{formatMoney(selected.available_amount)}</p>
                </div>
              </div>
            ) : null}
            <label className="grid min-w-0 gap-1.5 text-sm font-medium">Amount paid<input readOnly required type="number" min="0.01" max={selected.available_amount} step="0.01" value={selected.available_amount} className="h-11 w-full min-w-0 cursor-not-allowed rounded-lg border border-line bg-canvas px-3 py-2 text-ink" /></label>
            <label className="grid min-w-0 gap-1.5 text-sm font-medium">Payment date<input required type="date" max={new Date().toISOString().slice(0, 10)} value={paidAt} onChange={(event) => setPaidAt(event.target.value)} className="h-11 w-full min-w-0 rounded-lg border border-line px-3 py-2" /></label>
            <label className="grid min-w-0 gap-1.5 text-sm font-medium">Transaction reference<input required maxLength={255} value={reference} onChange={(event) => setReference(event.target.value)} className="h-11 w-full min-w-0 rounded-lg border border-line px-3 py-2" /></label>
            <label className="grid min-w-0 gap-1.5 text-sm font-medium sm:col-span-2">Proof of payment<input required type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf" onChange={(event) => setFile(event.target.files?.[0] || null)} className="w-full min-w-0 rounded-lg border border-line px-3 py-2 text-sm" /><span className="text-xs font-normal text-muted">JPG, PNG, WEBP, or PDF. Maximum 5 MB.</span></label>
            <button disabled={submitting || !selectedId || !file} className="inline-flex min-h-12 w-full max-w-[200px] items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-11 sm:w-fit sm:rounded-lg sm:py-2"><Upload size={15} />{submitting ? 'Submitting…' : 'Submit proof for review'}</button>
          </form>
        </section>
      ) : null}
      <section className="overflow-hidden rounded-lg border border-line bg-white"><div className="border-b border-line px-4 py-3"><h2 className="font-semibold text-ink">Proof submission history · {month}</h2><p className="mt-1 text-sm text-muted">Submissions will be Reviewed by Admin.</p></div>{monthSubmissions.length ? <ul className="divide-y divide-line">{monthSubmissions.map((submission) => <li key={submission.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"><div><p className="font-medium text-ink">{submission.service_charge?.category} · {formatMoney(submission.amount)} · Ref {submission.transaction_reference}</p>{submission.status === 'rejected' && submission.rejection_reason ? <p className="mt-1 text-sm text-red-700">Reason: {submission.rejection_reason}</p> : null}</div><span className="inline-flex items-center gap-1 text-sm capitalize text-muted">{submission.status === 'approved' ? <CheckCircle2 size={15} /> : submission.status === 'rejected' ? <XCircle size={15} /> : <Clock3 size={15} />}{submission.status}</span></li>)}</ul> : <p className="p-5 text-sm text-muted">No submissions for this month.</p>}</section>
      {receipt ? <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4"><section role="dialog" aria-modal="true" aria-label="Service charge receipt" className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl"><div className="flex justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-muted">{receipt.snapshot?.company?.name || 'TerraOps'}</p>{receipt.snapshot?.company?.address ? <p className="mt-1 text-xs text-muted">{receipt.snapshot.company.address}</p> : null}<h2 className="mt-1 text-xl font-semibold text-ink">Service charge receipt</h2></div><button type="button" onClick={() => setReceipt(null)} className="rounded border border-line px-3 py-1 text-sm">Close</button></div><p className="mt-4 text-sm text-muted">Receipt {receipt.receipt_number} · {formatDate(receipt.issued_at)}</p><dl className="mt-4 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-muted">Tenant</dt><dd className="font-medium">{receipt.snapshot?.client?.full_name}</dd></div><div><dt className="text-muted">Property</dt><dd className="font-medium">{receipt.snapshot?.property?.name}</dd></div><div><dt className="text-muted">Charge</dt><dd className="font-medium">{receipt.snapshot?.service_charge?.category} · {formatBillingMonth(receipt.snapshot?.service_charge?.billing_month)}</dd></div><div><dt className="text-muted">Amount paid</dt><dd className="font-medium">{formatMoney(receipt.snapshot?.payment?.amount)}</dd></div><div><dt className="text-muted">Remaining balance</dt><dd className="font-medium">{formatMoney(receipt.snapshot?.service_charge?.balance)}</dd></div><div><dt className="text-muted">Transaction reference</dt><dd className="break-all font-medium">{receipt.snapshot?.payment?.reference || '—'}</dd></div><div><dt className="text-muted">Payment date and time</dt><dd className="font-medium">{receipt.snapshot?.payment?.paid_date} {receipt.snapshot?.payment?.paid_time} ({receipt.snapshot?.payment?.paid_weekday})</dd></div></dl><button type="button" onClick={() => window.print()} className="mt-5 rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white print:hidden">Print receipt</button></section></div> : null}
    </div>
  )
}
