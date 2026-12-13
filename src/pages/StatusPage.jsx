import { useEffect } from 'react'
import { isRouteErrorResponse, useRouteError } from 'react-router-dom'
import ErrorPage from './ErrorPage'

const titles = {
  403: 'Access denied',
  404: 'Page not found',
  500: 'Something went wrong',
  503: 'Service unavailable',
}

export default function StatusPage({ status, ...props }) {
  useEffect(() => {
    const previous = document.title
    document.title = `${status} · ${titles[status]} | RoomEase`
    return () => { document.title = previous }
  }, [status])

  return <ErrorPage status={status} {...props} />
}

// This boundary can render even if a provider or a lazy page failed to load.
// Never display exception messages or the router's development stack trace.
export function RouteFailure() {
  const error = useRouteError()
  const status = isRouteErrorResponse(error) && titles[error.status] ? error.status : 500
  return <StatusPage status={status} />
}
