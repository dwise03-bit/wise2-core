import { HvacPaymentMethod } from '@prisma/client';
import { IsEnum, IsInt, IsISO8601, IsOptional, IsString, Min } from 'class-validator';

export class RecordHvacPaymentDto {
  @IsInt()
  @Min(1)
  amountCents!: number;

  @IsEnum(HvacPaymentMethod)
  method!: HvacPaymentMethod;

  @IsOptional()
  @IsString()
  reference?: string;

  @IsISO8601()
  receivedAt!: string;
}