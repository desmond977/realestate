import { useEffect, useState } from 'react'
import { clientBrandingApi } from '../services/clientApi'

let cachedBranding = null
let brandingRequest = null

export function useClientBranding() {
  const [branding, setBranding] = useState(cachedBranding)

  useEffect(() => {
    let active = true

    async function loadBranding() {
      try {
        if (!brandingRequest) {
          brandingRequest = clientBrandingApi.get().finally(() => { brandingRequest = null })
        }
        const response = await brandingRequest
        cachedBranding = response.data
        if (active) setBranding(response.data)
      } catch {
        if (!cachedBranding) {
          cachedBranding = { rental_management_enabled: false, tenant_management_enabled: false, real_estate_management_enabled: false }
        }
        if (active) setBranding(cachedBranding)
      }
    }

    function onSettingsUpdated() {
      loadBranding()
    }

    loadBranding()
    window.addEventListener('estateopsSettingsUpdated', onSettingsUpdated)
    return () => {
      active = false
      window.removeEventListener('estateopsSettingsUpdated', onSettingsUpdated)
    }
  }, [])

  return branding || {}
}
