import { HvacReadingKind } from '@prisma/client';

export function readingKindLabel(kind: HvacReadingKind | string): string {
  switch (kind) {
    case HvacReadingKind.TEST_IN:
    case 'TEST_IN':
      return 'Before repair';
    case HvacReadingKind.TEST_OUT:
    case 'TEST_OUT':
      return 'After repair';
    case HvacReadingKind.OTHER:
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
    case 'RECHECK':
      return 'Recheck';
    case 'OK':
      return 'OK';
    case 'LOW':
      return 'Low';
    case 'HIGH':
      return 'High';
    default:
      return result;
  }
}