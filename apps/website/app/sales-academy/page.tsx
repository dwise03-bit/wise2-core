import { notFound } from 'next/navigation';

// Sales Academy is internal-only and intentionally unpublished.
// Its archived material lives outside /public (see internal/sales-academy-archive).
export const dynamic = 'force-dynamic';

export default function SalesAcademyUnpublished() {
  notFound();
}
