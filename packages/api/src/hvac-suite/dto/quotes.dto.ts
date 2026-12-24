import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsInt, IsNumber, IsOptional, IsString, ValidateNested } from 'class-validator';

export class UpsertQuoteLineDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  description!: string;

  @IsNumber()
  quantity!: number;

  @IsInt()
  unitPriceCents!: number;

  @IsOptional()
  @IsBoolean()
  taxable?: boolean;

  @IsOptional()
  @IsString()
  priceItemId?: string;
}

export class UpsertQuoteOptionDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsInt()
  position!: number;

  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  summary?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpsertQuoteLineDto)
  lines?: UpsertQuoteLineDto[];
}

export class CreateHvacQuoteDto {
  @IsString()
  jobId!: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateHvacQuoteDto {
  @IsOptional()
  @IsString()
  notes?: string;
}