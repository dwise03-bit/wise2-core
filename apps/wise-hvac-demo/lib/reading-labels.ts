export function readingKindLabel(kind: string | null | undefined): string {
  switch (kind) {
    case 'TEST_IN':
      return 'Before repair';
    case 'TEST_OUT':
      return 'After repair';
    case 'OTHER':
      return 'Other';
    default:
      return 'Reading';
  }
}

export function checkResultPlain(result: string): string {
  switch (result) {
    case 'OK':
    case 'PASS':
      return 'OK';
    case 'LOW':
      return 'Low';
    case 'HIGH':
      return 'High';
    case 'WARN':
      return 'Attention';
    case 'FAIL':
      return 'Out of range';
    case 'NOT_CHECKED':
      return 'Not recorded';
    case 'NEEDS_OEM_TARGET':
      return 'Needs manufacturer target';
    case 'RECHECK':
      return 'Recheck';
    default:
      return result;
  }
}

export function formatRefrigerantLabel(raw: string | null | undefined): string {
  if (!raw) return '—';
  return raw.replace(/_/g, '-');
}