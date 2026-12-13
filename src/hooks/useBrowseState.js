import { useLocation } from 'react-router-dom'
import { useSitePaths } from '../context/SitePaths'

// Carry only the results query and history key through the listing and room views.
export default function useBrowseState() {
  const paths = useSitePaths()
  const { pathname, search, key } = useLocation()
  return pathname === paths.browse ? { browseSearch: search, browseKey: key } : undefined
}
