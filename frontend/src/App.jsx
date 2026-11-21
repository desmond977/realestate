import { lazy, Suspense } from 'react'
import { LoaderCircle } from 'lucide-react'
import { Navigate, Outlet, Route, Routes, useOutletContext } from 'react-router-dom'
import { ProtectedRoute } from './auth/ProtectedRoute.jsx'
import { useAuth } from './auth/AuthContext.js'

const lazyNamed = (loader, exportName) =>
  lazy(() => loader().then((module) => ({ default: module[exportName] })))

const ProtectedClientRoute = lazy(() => import('./components/client/ProtectedClientRoute.jsx'))
const ClientLayout = lazyNamed(() => import('./components/client/ClientLayout.jsx'), 'ClientLayout')
const DashboardLayout = lazyNamed(() => import('./components/layout/DashboardLayout.jsx'), 'DashboardLayout')
const AllocationsPage = lazyNamed(() => import('./pages/AllocationsPage.jsx'), 'AllocationsPage')
const ClientsPage = lazyNamed(() => import('./pages/ClientsPage.jsx'), 'ClientsPage')
const DashboardPage = lazyNamed(() => import('./pages/DashboardPage.jsx'), 'DashboardPage')
const RentalDashboardPage = lazyNamed(() => import('./pages/RentalDashboardPage.jsx'), 'RentalDashboardPage')
const PaymentApprovalsPage = lazyNamed(() => import('./pages/PaymentApprovalsPage.jsx'), 'PaymentApprovalsPage')
const DocumentsPage = lazyNamed(() => import('./pages/DocumentsPage.jsx'), 'DocumentsPage')
const LoginPage = lazyNamed(() => import('./pages/LoginPage.jsx'), 'LoginPage')
const PropertiesPage = lazyNamed(() => import('./pages/PropertiesPage.jsx'), 'PropertiesPage')
const ProfilePage = lazyNamed(() => import('./pages/ProfilePage.jsx'), 'ProfilePage')
const ReceiptsPage = lazyNamed(() => import('./pages/ReceiptsPage.jsx'), 'ReceiptsPage')
const RealtorsPage = lazyNamed(() => import('./pages/RealtorsPage.jsx'), 'RealtorsPage')
const RentalsPage = lazyNamed(() => import('./pages/RentalsPage.jsx'), 'RentalsPage')
const RentalDetailsPage = lazyNamed(() => import('./pages/RentalDetailsPage.jsx'), 'RentalDetailsPage')
const RentalPaymentsPage = lazyNamed(() => import('./pages/RentalPaymentsPage.jsx'), 'RentalPaymentsPage')
const RentalPaymentDetailsPage = lazyNamed(() => import('./pages/RentalPaymentDetailsPage.jsx'), 'RentalPaymentDetailsPage')
const ServiceChargesPage = lazyNamed(() => import('./pages/ServiceChargesPage.jsx'), 'ServiceChargesPage')
const ServiceChargeDetailsPage = lazyNamed(() => import('./pages/ServiceChargeDetailsPage.jsx'), 'ServiceChargeDetailsPage')
const SettingsPage = lazyNamed(() => import('./pages/SettingsPage.jsx'), 'SettingsPage')
const UsersPage = lazyNamed(() => import('./pages/UsersPage.jsx'), 'UsersPage')
const ClientDashboardPage = lazyNamed(() => import('./pages/client/ClientDashboardPage.jsx'), 'ClientDashboardPage')
const ClientDocumentsPage = lazyNamed(() => import('./pages/client/ClientDocumentsPage.jsx'), 'ClientDocumentsPage')
const ClientLoginPage = lazy(() => import('./pages/client/ClientLoginPage.jsx'))
const ClientRentPaymentsPage = lazyNamed(() => import('./pages/client/ClientRentPaymentsPage.jsx'), 'ClientRentPaymentsPage')
const ClientRentalPropertiesPage = lazyNamed(() => import('./pages/client/ClientRentalPropertiesPage.jsx'), 'ClientRentalPropertiesPage')
const ClientServiceChargesPage = lazyNamed(() => import('./pages/client/ClientServiceChargesPage.jsx'), 'ClientServiceChargesPage')
const ClientProfilePage = lazy(() => import('./pages/client/ClientProfilePage.jsx'))
const ClientPropertiesPage = lazyNamed(() => import('./pages/client/ClientPropertiesPage.jsx'), 'ClientPropertiesPage')
const ClientReceiptsPage = lazyNamed(() => import('./pages/client/ClientReceiptsPage.jsx'), 'ClientReceiptsPage')
const ClientRegisterPage = lazy(() => import('./pages/client/ClientRegisterPage.jsx'))

function RouteFallback() {
  return (
    <div role="status" aria-live="polite" className="grid min-h-screen place-items-center bg-canvas px-4 text-sm font-medium text-muted">
      <span className="inline-flex items-center gap-3 rounded-lg border border-line bg-white px-5 py-4 shadow-sm">
        <LoaderCircle size={20} className="animate-spin text-brand" aria-hidden="true" />
        <span>Loading your workspace</span>
      </span>
    </div>
  )
}

function RentalModuleRoute({ client = false }) {
  const context = useOutletContext()
  const { rentalManagementEnabled, rentalSettingsLoaded } = context

  if (!rentalSettingsLoaded) return <RouteFallback />
  return rentalManagementEnabled
    ? <Outlet context={context} />
    : <Navigate to={client ? '/client/dashboard' : '/dashboard'} replace />
}

function TenantModuleRoute({ client = false }) {
  const context = useOutletContext()
  const { tenantManagementEnabled, tenantSettingsLoaded } = context

  if (!tenantSettingsLoaded) return <RouteFallback />
  return tenantManagementEnabled
    ? <Outlet context={context} />
    : <Navigate to={client ? '/client/service-charges' : '/rental-dashboard'} replace />
}

function TenantDirectoryRoute() {
  const { tenantManagementEnabled, tenantSettingsLoaded } = useOutletContext()
  const { user } = useAuth()

  if (!tenantSettingsLoaded) return <RouteFallback />
  return tenantManagementEnabled || user?.role === 'admin'
    ? <ClientsPage />
    : <Navigate to="/rental-dashboard" replace />
}

function RealEstateModuleRoute({ client = false }) {
  const context = useOutletContext()
  const { realEstateManagementEnabled, realEstateSettingsLoaded } = context

  if (!realEstateSettingsLoaded) return <RouteFallback />
  return realEstateManagementEnabled
    ? <Outlet context={context} />
    : <Navigate to={client ? '/client/rental-properties' : '/profile'} replace />
}

function ClientHomeRoute() {
  const context = useOutletContext()

  if (!context.realEstateSettingsLoaded) return <RouteFallback />
  return <Navigate to={context.realEstateManagementEnabled ? '/client/dashboard' : '/client/rental-properties'} replace />
}

function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/client/login" element={<ClientLoginPage />} />
        <Route path="/client/register" element={<ClientRegisterPage />} />
        <Route
          path="/client"
          element={
            <ProtectedClientRoute>
              <ClientLayout />
            </ProtectedClientRoute>
          }
        >
          <Route index element={<ClientHomeRoute />} />
          <Route element={<RealEstateModuleRoute client />}>
          <Route path="dashboard" element={<ClientDashboardPage />} />
          <Route path="properties" element={<ClientPropertiesPage />} />
          <Route path="documents" element={<ClientDocumentsPage />} />
          <Route path="receipts" element={<ClientReceiptsPage />} />
          </Route>
          <Route path="rental-properties" element={<ClientRentalPropertiesPage />} />
          <Route element={<RentalModuleRoute client />}>
            <Route path="service-charges" element={<ClientServiceChargesPage />} />
            <Route element={<TenantModuleRoute client />}>
              <Route path="rent-payments" element={<ClientRentPaymentsPage />} />
            </Route>
          </Route>
          <Route path="profile" element={<ClientProfilePage />} />
          <Route path="*" element={<Navigate to="/client/dashboard" replace />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route element={<RealEstateModuleRoute />}>
            <Route index element={<DashboardPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/realtors" element={<RealtorsPage />} />
            <Route element={<ProtectedRoute roles={['admin', 'staff', 'accountant']} />}>
              <Route path="/clients" element={<ClientsPage />} />
            </Route>
            <Route element={<ProtectedRoute roles={['admin', 'staff', 'accountant']} />}>
              <Route path="/allocations" element={<AllocationsPage />} />
            </Route>
            <Route element={<ProtectedRoute roles={['admin', 'staff', 'accountant']} />}>
            </Route>
            <Route element={<ProtectedRoute roles={['admin', 'staff', 'accountant']} />}>
              <Route path="/properties" element={<PropertiesPage />} />
            </Route>
            <Route element={<ProtectedRoute roles={['admin', 'staff', 'accountant']} />}>
              <Route path="/receipts" element={<ReceiptsPage />} />
            </Route>
            <Route element={<ProtectedRoute roles={['admin', 'staff', 'accountant']} />}>
              <Route path="/documents" element={<DocumentsPage />} />
            </Route>
            </Route>
            <Route element={<ProtectedRoute roles={['admin', 'staff', 'accountant']} />}>
              <Route element={<RentalModuleRoute />}>
                <Route path="/rental-dashboard" element={<RentalDashboardPage />} />
                <Route path="/rentals" element={<RentalsPage />} />
                <Route path="/service-charges" element={<ServiceChargesPage />} />
                <Route path="/service-charges/:serviceChargeId" element={<ServiceChargeDetailsPage />} />
                <Route path="/occupants" element={<TenantDirectoryRoute />} />
                <Route element={<TenantModuleRoute />}>
                  <Route path="/rentals/:rentalId" element={<RentalDetailsPage />} />
                  <Route path="/rental-payments" element={<RentalPaymentsPage />} />
                  <Route path="/rental-payments/:periodId" element={<RentalPaymentDetailsPage />} />
                </Route>
              </Route>
            </Route>
            <Route path="/profile" element={<ProfilePage />} />
            <Route element={<ProtectedRoute roles={['admin']} />}>
              <Route element={<RentalModuleRoute />}>
                <Route path="/payment-approvals" element={<PaymentApprovalsPage />} />
              </Route>
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/users" element={<UsersPage />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  )
}

export default App
