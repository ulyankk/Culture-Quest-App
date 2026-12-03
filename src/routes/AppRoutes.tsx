import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import SessionGate from '../components/auth/SessionGate'
import ResourceStatus from '../components/ui/ResourceStatus'

const AuthPage = lazy(() => import('../pages/AuthPage'))
const CatalogPage = lazy(() => import('../pages/CatalogPage'))
const AccountPage = lazy(() => import('../pages/AccountPage'))
const MuseumPage = lazy(() => import('../pages/MuseumPage'))
const CollectionPage = lazy(() => import('../pages/CollectionPage'))
const QuestPage = lazy(() => import('../pages/QuestPage'))
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'))
const AdminPage = lazy(() => import('../pages/AdminPage'))

export default function AppRoutes() {
  return <Suspense fallback={<main className="mx-auto max-w-5xl p-8"><ResourceStatus loading /></main>}>
    <Routes>
      <Route path="/admin" element={<AdminPage />} />
      <Route path="/" element={<AuthPage />} />
      <Route path="/login" element={<AuthPage />} />
      <Route path="/register" element={<AuthPage />} />
      <Route path="/catalog" element={<CatalogPage />} />
      <Route path="/museums/:slug" element={<MuseumPage />} />
      <Route path="/collection" element={<SessionGate><CollectionPage /></SessionGate>} />
      <Route path="/visits/:id" element={<SessionGate><QuestPage /></SessionGate>} />
      <Route path="/account" element={<SessionGate><AccountPage /></SessionGate>} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  </Suspense>
}
