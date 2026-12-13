import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { BASE_PATH } from './config/base'
import { AuthProvider } from './context/AuthContext'
import { DataProvider } from './context/DataContext'
import { ThemeProvider } from './context/ThemeContext'
import { ToastProvider } from './context/ToastContext'
import StatusPage, { RouteFailure } from './pages/StatusPage'
import App, { routes } from './App'
import 'bootstrap/dist/css/bootstrap.min.css'
import '@fontsource/abril-fatface/latin-400.css'
import '@fontsource-variable/open-sans/wght.css'
import './index.css'
import './styles/site.css'
import './styles/site-pages.css'
import './styles/app.css'

function Root() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <DataProvider>
            <App />
          </DataProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  )
}

// A "data router": unlike BrowserRouter it can animate page changes (document.startViewTransition,
// for the links that ask for it with `viewTransition`). The routes themselves are in App.jsx.
const router = createBrowserRouter([
  // Status pages remain available when session or catalog services are offline.
  ...[403, 404, 500, 503].map((status) => ({ path: '/' + status, element: <StatusPage status={status} /> })),
  { element: <Root />, errorElement: <RouteFailure />, children: routes },
  { path: '*', element: <StatusPage status={404} /> },
], { basename: BASE_PATH.replace(/\/$/, '') || '/' })

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
