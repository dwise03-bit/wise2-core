import { IsArray, IsBoolean, IsInt, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class QuoteTemplateLineDto {
  @IsInt()
  @Min(1)
  optionPosition!: number;

  @IsInt()
  @Min(1)
  linePosition!: number;

  @IsOptional()
  @IsString()
  priceItemId?: string;

  @IsString()
  description!: string;

  @IsString()
  quantity!: string;
}

export class CreateQuoteTemplateDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  summary?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuoteTemplateLineDto)
  lines!: QuoteTemplateLineDto[];
}

export class UpdateQuoteTemplateDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  summary?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuoteTemplateLineDto)
  lines?: QuoteTemplateLineDto[];
}

export class ApplyQuoteTemplateDto {
  @IsString()
  templateId!: string;
}