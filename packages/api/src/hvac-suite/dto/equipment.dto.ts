import {
  HvacEquipmentType,
  HvacMeteringDevice,
  HvacRefrigerantType,
} from '@prisma/client';
import { IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateHvacEquipmentDto {
  @IsEnum(HvacEquipmentType)
  equipmentType!: HvacEquipmentType;

  @IsString()
  manufacturer!: string;

  @IsString()
  model!: string;

  @IsString()
  serial!: string;

  @IsEnum(HvacRefrigerantType)
  refrigerant!: HvacRefrigerantType;

  @IsOptional()
  @IsEnum(HvacMeteringDevice)
  meteringDevice?: HvacMeteringDevice;

  @IsOptional()
  @IsNumber()
  nominalTons?: number;

  @IsOptional()
  @IsString()
  voltage?: string;

  @IsOptional()
  @IsString()
  phase?: string;

  @IsOptional()
  @IsString()
  filterSize?: string;

  @IsOptional()
  @IsString()
  installDate?: string;

  @IsOptional()
  @IsString()
  warrantyEnd?: string;

  @IsOptional()
  @IsNumber()
  oemTargetSubcoolF?: number;

  @IsOptional()
  @IsNumber()
  oemTargetSuperheatF?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateHvacEquipmentDto extends CreateHvacEquipmentDto {}