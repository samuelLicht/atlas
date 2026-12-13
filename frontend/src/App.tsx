import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ExplorePage from './pages/ExplorePage'
import LandingPage from './pages/LandingPage'
import NotFoundPage from './pages/NotFoundPage'
import PlanPage from './pages/PlanPage'
import TripsPage from './pages/TripsPage'
import AuthCallbackPage from './pages/AuthCallbackPage'
import InvitePage from './pages/InvitePage'
import SharedTripPage from './pages/SharedTripPage'
import AuthProvider from './state/AuthProvider'
import ItineraryProvider from './state/ItineraryProvider'

export default function App() {
  return (
    <AuthProvider>
      <ItineraryProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<LandingPage />} />
          <Route path="explorar" element={<ExplorePage />} />
          <Route path="planificar" element={<PlanPage />} />
          <Route path="viajes" element={<TripsPage />} />
          <Route path="compartido/:token" element={<SharedTripPage />} />
          <Route path="invitacion/:token" element={<InvitePage />} />
          <Route path="auth/callback" element={<AuthCallbackPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      </ItineraryProvider>
    </AuthProvider>
  )
}
