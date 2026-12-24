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
    case 'PASS':
      return 'OK';
    case 'WARN':
      return 'Attention';
    case 'FAIL':
      return 'Out of range';
    case 'NEEDS_OEM_TARGET':
      return 'Needs manufacturer target';
    default:
      return result;
  }
}