import { PrismaService } from '../prisma/prisma.service';
import { withTenant } from '../common/prisma/tenant-isolation';
import { buildReadingComparison } from './reading-comparison.util';

export async function refreshJobReadingComparison(prisma: PrismaService, tenantId: string, jobId: string) {
  const sets = await prisma.hvacReadingSet.findMany({
    where: withTenant(tenantId, { jobId }),
    select: {
      kind: true,
      capturedAt: true,
      superheatF: true,
      subcoolingF: true,
      deltaTF: true,
      suctionPsig: true,
      liquidPsig: true,
      returnDbF: true,
      supplyDbF: true,
    },
  });
  const comparison = buildReadingComparison(sets);
  await prisma.hvacJob.update({
    where: { id: jobId },
    data: { readingComparisonJson: comparison ?? {} },
  });
  return comparison;
}