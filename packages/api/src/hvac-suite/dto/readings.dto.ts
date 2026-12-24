import {
  HvacReadingKind,
  HvacReadingMode,
  HvacReadingSource,
  HvacRefrigerantType,
} from '@prisma/client';
import { IsEnum, IsISO8601, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateHvacReadingSetDto {
  @IsString()
  jobId!: string;

  @IsOptional()
  @IsString()
  equipmentId?: string;

  @IsEnum(HvacReadingKind)
  kind!: HvacReadingKind;

  @IsEnum(HvacReadingMode)
  mode!: HvacReadingMode;

  @IsEnum(HvacReadingSource)
  source!: HvacReadingSource;

  @IsISO8601()
  capturedAt!: string;

  @IsOptional()
  @IsEnum(HvacRefrigerantType)
  refrigerant?: HvacRefrigerantType;

  @IsOptional() @IsNumber() suctionPsig?: number;
  @IsOptional() @IsNumber() liquidPsig?: number;
  @IsOptional() @IsNumber() suctionLineTempF?: number;
  @IsOptional() @IsNumber() liquidLineTempF?: number;
  @IsOptional() @IsNumber() dischargeTempF?: number;
  @IsOptional() @IsNumber() outdoorDbF?: number;
  @IsOptional() @IsNumber() indoorWbF?: number;
  @IsOptional() @IsNumber() returnDbF?: number;
  @IsOptional() @IsNumber() supplyDbF?: number;
  @IsOptional() @IsNumber() returnWbF?: number;
  @IsOptional() @IsNumber() supplyWbF?: number;
  @IsOptional() @IsNumber() returnStaticInWc?: number;
  @IsOptional() @IsNumber() supplyStaticInWc?: number;
  @IsOptional() @IsNumber() voltageL1?: number;
  @IsOptional() @IsNumber() voltageL2?: number;
  @IsOptional() @IsNumber() currentL1?: number;
  @IsOptional() @IsNumber() currentL2?: number;
  @IsOptional() @IsNumber() capacitanceMfd?: number;
  @IsOptional() @IsNumber() suctionDewF?: number;
  @IsOptional() @IsNumber() liquidBubbleF?: number;
  @IsOptional() @IsNumber() superheatF?: number;
  @IsOptional() @IsNumber() subcoolingF?: number;
  @IsOptional() @IsNumber() deltaTF?: number;
  @IsOptional() @IsNumber() tespInWc?: number;
}