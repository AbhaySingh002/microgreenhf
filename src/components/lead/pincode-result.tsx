import { MapPin } from "lucide-react"
import type { AddressBlock } from "@/lib/lead-types"

/** City, district and state found for a pincode, as one line. */
export function PincodeResult({ address }: { address: AddressBlock }) {
  if (!address.city) return null
  const place = [...new Set([address.city, address.district, address.state])]
  return (
    <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
      <MapPin size={14} strokeWidth={2} aria-hidden="true" />
      {place.join(", ")}
    </p>
  )
}
