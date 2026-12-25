import { HvacPriceItemKind } from '@prisma/client';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreatePriceItemDto {
  @IsOptional()
  @IsString()
  code?: string;

  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsEnum(HvacPriceItemKind)
  kind?: HvacPriceItemKind;

  @IsOptional()
  @IsInt()
  @Min(0)
  unitCostCents?: number;

  @IsInt()
  @Min(0)
  unitPriceCents!: number;

  @IsOptional()
  @IsBoolean()
  taxable?: boolean;
}

export class UpdatePriceItemDto extends CreatePriceItemDto {
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}