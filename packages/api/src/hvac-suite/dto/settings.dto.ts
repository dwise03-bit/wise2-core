import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class UpdateHvacSettingsDto {
  @IsOptional()
  @IsString()
  displayName?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  licenseNumber?: string;

  @IsOptional()
  @IsString()
  invoicePrefix?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100_000)
  taxRateBps?: number;

  @IsOptional()
  superheatToleranceF?: number;

  @IsOptional()
  subcoolToleranceF?: number;

  @IsOptional()
  @IsString()
  paymentTermsText?: string;

  @IsOptional()
  @IsString()
  timeZone?: string;
}