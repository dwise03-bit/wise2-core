import { IsBoolean, IsISO8601, IsObject, IsOptional, IsString } from 'class-validator';

export class SaveHvacReportDto {
  @IsOptional()
  @IsString()
  customerSummary?: string;

  @IsOptional()
  @IsString()
  recommendations?: string;

  @IsOptional()
  @IsObject()
  snapshotJson?: Record<string, unknown>;

  @IsOptional()
  @IsBoolean()
  finalize?: boolean;
}

export class ShareReportDto {
  @IsISO8601()
  expiresAt!: string;
}