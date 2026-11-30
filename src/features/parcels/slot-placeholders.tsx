'use client';

import type { ProofViewerProps } from '@/shared/types/parcel-slots';

/* Stands in for M3's H35 ProofViewer until it ships. */

export function ProofViewerPlaceholder({ parcel }: ProofViewerProps) {
  return <section aria-labelledby="proof-title" className="parcel-detail-record" data-slot="proof-viewer">
    <h2 id="proof-title">Delivery proof</h2>
    <p className="section-label">A delivery photo is on record for {parcel.trackingNumber}.</p>
  </section>;
}
