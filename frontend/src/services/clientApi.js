import { api } from '../api/client'

const CLIENT_API_PREFIX = '/client'

function clientPath(path) {
  return `${CLIENT_API_PREFIX}${path}`
}

export const clientAuthApi = {
  login: (payload) => api.post(clientPath('/auth/login'), payload),
  register: (payload) => api.post(clientPath('/auth/register'), payload),
  logout: () => api.post(clientPath('/auth/logout')),
  profile: () => api.get(clientPath('/auth/profile')),
}

export const clientBrandingApi = {
  get: () => api.get(clientPath('/branding')),
}

export const dashboardApi = {
  getDashboard: () => api.get(clientPath('/dashboard')),
  getSummary: () => api.get(clientPath('/dashboard/summary')),
  getDetails: () => api.get(clientPath('/dashboard/details')),
}

export const propertiesApi = {
  list: () => api.get(clientPath('/properties')),
  show: (allocationId) => api.get(clientPath(`/properties/${allocationId}`)),
}

export const paymentsApi = {
  list: () => api.get(clientPath('/payments')),
  show: (paymentId) => api.get(clientPath(`/payments/${paymentId}`)),
}

export const serviceChargesApi = {
  list: (month) => api.get(clientPath('/service-charges'), { params: { month } }),
}

export const rentalPaymentsApi = {
  list: () => api.get(clientPath('/rent-payments')),
  paystackAvailability: () => api.get(clientPath('/paystack/availability')),
  startPaystackCheckout: (payload) => api.post(clientPath('/paystack/checkout'), payload),
  paystackStatus: (reference) => api.get(clientPath(`/paystack/${encodeURIComponent(reference)}`)),
}

export const rentalPropertiesApi = {
  list: () => api.get(clientPath('/rental-properties')),
}

export const paymentProofSubmissionsApi = {
  options: () => api.get(clientPath('/payment-proof-submissions/options')),
  list: (page = 1) => api.get(clientPath('/payment-proof-submissions'), { params: { page } }),
  submit: (payload) =>
    api.post(clientPath('/payment-proof-submissions'), payload, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  proof: (submissionId) =>
    api.get(clientPath(`/payment-proof-submissions/${submissionId}/proof`), {
      responseType: 'blob',
    }),
}

export const receiptsApi = {
  list: () => api.get(clientPath('/receipts')),
  show: (receiptId) => api.get(clientPath(`/receipts/${receiptId}`)),
  document: (receiptId) => api.get(clientPath(`/receipts/${receiptId}/document`)),
  download: (receiptId) =>
    api.get(clientPath(`/receipts/${receiptId}/download`), {
      responseType: 'blob',
    }),
}

export const documentsApi = {
  list: () => api.get(clientPath('/documents')),
  view: (allocationId, templateId) =>
    api.get(clientPath(`/documents/allocations/${allocationId}/templates/${templateId}/view`), {
      responseType: 'text',
    }),
}

export const balancesApi = {
  list: () => api.get(clientPath('/balances')),
  summary: () => api.get(clientPath('/balances/summary')),
}

export const profileApi = {
  getProfile: () => api.get(clientPath('/profile')),
  updateProfile: (payload) => api.put(clientPath('/profile'), payload),
  updatePassword: (payload) => api.put(clientPath('/profile/password'), payload),
  updateProfileImage: (payload) =>
    api.post(clientPath('/profile/image'), payload, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteProfileImage: () => api.delete(clientPath('/profile/image')),
}
