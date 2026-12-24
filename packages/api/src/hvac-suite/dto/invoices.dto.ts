import { IsISO8601, IsOptional, IsString } from 'class-validator';

export class CreateHvacInvoiceDto {
  @IsString()
  jobId!: string;

  @IsString()
  quoteId!: string;

  @IsOptional()
  @IsISO8601()
  issuedAt?: string;

  @IsOptional()
  @IsISO8601()
  dueAt?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}