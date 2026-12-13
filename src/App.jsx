import { lazy, Suspense, useEffect } from 'react'
import { createRoutesFromElements, Navigate, Outlet, Route, useLocation } from 'react-router-dom'
import StatusPage from './pages/StatusPage'
import { ADMIN_PANEL_URL } from './config/navigation'
import { useAuth } from './context/AuthContext'
import DashboardLayout from './components/layout/DashboardLayout'
import PublicLayout, { PublicContainer } from './components/layout/PublicLayout'
import { FullPageSpinner } from './components/ui/feedback'

// Each page is its own chunk, loaded on first visit (the layout shows a skeleton meanwhile).
// The public pages (`true`) are also fetched quietly once the browser is idle, so a page change
// to them doesn't wait for a download, which matters because an animated page change can't wait.
const PRELOAD = []
function lazyPage(load, preload = false) {
  let started
  const start = () =>
    (started ??= load().catch((error) => {
      started = undefined
      throw error
    }))
  if (preload) PRELOAD.push(start)
  return lazy(start)
}

const Landing = lazyPage(() => import('./pages/Landing'), true)
const Login = lazyPage(() => import('./pages/Login'))
const Signup = lazyPage(() => import('./pages/Signup'))
const ForgotPassword = lazyPage(() => import('./pages/ForgotPassword'))
const GoogleReturn = lazyPage(() => import('./pages/GoogleReturn'))
const About = lazyPage(() => import('./pages/public/About'), true)
const Contact = lazyPage(() => import('./pages/public/Contact'), true)
const Services = lazyPage(() => import('./pages/public/Services'), true)
const Legal = lazyPage(() => import('./pages/public/Legal'), true)
const Notifications = lazyPage(() => import('./pages/shared/Notifications'))
const Messages = lazyPage(() => import('./pages/shared/Messages'))
const Profile = lazyPage(() => import('./pages/shared/Profile'))
const Settings = lazyPage(() => import('./pages/shared/Settings'))
const BoarderDashboard = lazyPage(() => import('./pages/boarder/BoarderDashboard'))
const BrowseRooms = lazyPage(() => import('./pages/boarder/BrowseRooms'), true)
const RoomDetails = lazyPage(() => import('./pages/boarder/RoomDetails'), true)
const MyRoom = lazyPage(() => import('./pages/boarder/MyRoom'))
const MyReservations = lazyPage(() => import('./pages/boarder/MyReservations'))
const MyFavorites = lazyPage(() => import('./pages/boarder/MyFavorites'))
const CompareRooms = lazyPage(() => import('./pages/boarder/CompareRooms'), true)
const LandlordDashboard = lazyPage(() => import('./pages/landlord/LandlordDashboard'))
const MyListings = lazyPage(() => import('./pages/landlord/MyListings'))
const ListingForm = lazyPage(() => import('./pages/landlord/ListingForm'))
const ListingView = lazyPage(() => import('./pages/landlord/ListingView'))
const RoomEditorPage = lazyPage(() => import('./pages/landlord/RoomEditorPage'))
const RoomAvailability = lazyPage(() => import('./pages/landlord/RoomAvailability'))
const ReservationRequests = lazyPage(() => import('./pages/landlord/ReservationRequests'))
const Analytics = lazyPage(() => import('./pages/landlord/Analytics'))

// Sends signed-out visitors to /login and keeps each role inside its own dashboard.
function RequireRole({ role, children }) {
  const { user, ready, sessionFailure } = useAuth()
  const location = useLocation()

  // Wait for the server to say who is signed in before sending anyone to /login.
  if (!ready) return <FullPageSpinner />
  if (!user && sessionFailure) return <StatusPage status={sessionFailure} />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search, role }} />
  if (user.role !== role) return <StatusPage status={403} role={user.role} />
  return children
}

function AdminPanelRedirect() {
  useEffect(() => {
    window.location.replace(ADMIN_PANEL_URL)
  }, [])
  return <FullPageSpinner />
}

// The root of the router: quietly fetches the public pages, and holds the Suspense boundary for
// pages outside the two layouts (sign in, sign up).
export default function App() {
  const { pathname } = useLocation()
  const browsing = /^\/(rooms(?:\/|$)|boarder\/(?:browse(?:\/|$)|rooms\/))/i.test(pathname)
  useEffect(() => {
    // Extra page downloads would compete with the banner and room data on browse and listing routes.
    if (browsing || navigator.connection?.saveData) return undefined
    const run = () => PRELOAD.forEach((load) => load().catch(() => {}))
    if ('requestIdleCallback' in window) {
      const id = requestIdleCallback(run, { timeout: 4000 })
      return () => cancelIdleCallback(id)
    }
    const id = setTimeout(run, 2000)
    return () => clearTimeout(id)
  }, [browsing])

  return (
    <Suspense fallback={<FullPageSpinner />}>
      <Outlet />
    </Suspense>
  )
}

// Every page, as the route objects main.jsx hands to createBrowserRouter. They have to be real
// router routes (not a nested <Routes>) so that links can animate the change of page.
export const routes = createRoutesFromElements(
  <>
    {/* Public site: anyone can browse rooms without an account ("Find Place to Stay"). */}
    <Route element={<PublicLayout />}>
      <Route index element={<Landing />} />
      <Route path="rooms" element={<PublicContainer />}>
        <Route index element={<BrowseRooms />} />
        <Route path="compare" element={<CompareRooms />} />
        <Route path=":listingId" element={<RoomDetails />} />
        <Route path=":listingId/:roomId" element={<RoomDetails />} />
      </Route>
      <Route path="services" element={<Services />} />
      <Route path="about" element={<About />} />
      <Route path="contact" element={<Contact />} />
      <Route path="privacy" element={<Legal page="privacy" />} />
      <Route path="terms" element={<Legal page="terms" />} />
    </Route>

    <Route path="/login" element={<Login />} />
    <Route path="/signup" element={<Signup />} />
    <Route path="/forgot-password" element={<ForgotPassword />} />
    <Route path="/auth/google" element={<GoogleReturn />} />

    <Route
      path="/boarder"
      element={
        <RequireRole role="boarder">
          <DashboardLayout role="boarder" />
        </RequireRole>
      }
    >
      <Route index element={<BoarderDashboard />} />
      <Route path="browse" element={<BrowseRooms />} />
      <Route path="rooms/:listingId" element={<RoomDetails />} />
      <Route path="rooms/:listingId/:roomId" element={<RoomDetails />} />
      <Route path="compare" element={<CompareRooms />} />
      <Route path="my-room" element={<MyRoom />} />
      <Route path="reservations" element={<MyReservations />} />
      <Route path="favorites" element={<MyFavorites />} />
      <Route path="messages" element={<Messages role="boarder" />} />
      <Route path="messages/:conversationId" element={<Messages role="boarder" />} />
      <Route path="notifications" element={<Notifications />} />
      <Route path="profile" element={<Profile />} />
      <Route path="settings" element={<Settings />} />
      <Route path="*" element={<StatusPage status={404} embedded role="boarder" />} />
    </Route>

    <Route
      path="/landlord"
      element={
        <RequireRole role="landlord">
          <DashboardLayout role="landlord" />
        </RequireRole>
      }
    >
      <Route index element={<LandlordDashboard />} />
      <Route path="listings" element={<MyListings />} />
      <Route path="listings/:listingId" element={<ListingView />} />
      <Route path="listings/:listingId/edit" element={<ListingForm />} />
      <Route path="add-listing" element={<ListingForm />} />
      <Route path="listings/:listingId/rooms/:roomId" element={<RoomEditorPage />} />
      <Route path="availability" element={<RoomAvailability />} />
      <Route path="reservations" element={<ReservationRequests />} />
      <Route path="analytics" element={<Analytics />} />
      <Route path="messages" element={<Messages role="landlord" />} />
      <Route path="messages/:conversationId" element={<Messages role="landlord" />} />
      <Route path="notifications" element={<Notifications />} />
      <Route path="profile" element={<Profile />} />
      <Route path="settings" element={<Settings />} />
      <Route path="*" element={<StatusPage status={404} embedded role="landlord" />} />
    </Route>

    {/* Admins and super admins use the AdminLTE panel (backend/admin, PHP + MySQL). */}
    <Route path="/admin/*" element={<AdminPanelRedirect />} />

    <Route path="/index.html" element={<Navigate to="/" replace />} />
    <Route path="/index.php" element={<Navigate to="/" replace />} />
  </>,
)
