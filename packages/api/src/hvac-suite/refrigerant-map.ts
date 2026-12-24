import { normalizeRefrigerant, type Refrigerant } from '@wise2/hvac-refrigerant';

/** Maps Prisma `HvacRefrigerantType` enum values to package refrigerant ids. */
export function mapPrismaRefrigerant(value: string | null | undefined): Refrigerant | null {
  return normalizeRefrigerant(value);
}