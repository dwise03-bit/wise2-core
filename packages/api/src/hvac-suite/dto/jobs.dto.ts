import { HvacJobPriority, HvacJobStatus, HvacJobType } from '@prisma/client';
import { IsEnum, IsISO8601, IsOptional, IsString } from 'class-validator';

export class CreateHvacJobDto {
  @IsString()
  customerId!: string;

  @IsString()
  locationId!: string;

  @IsOptional()
  @IsString()
  equipmentId?: string;

  @IsOptional()
  @IsString()
  assignedUserId?: string;

  @IsISO8601()
  scheduledStart!: string;

  @IsOptional()
  @IsISO8601()
  scheduledEnd?: string;

  @IsOptional()
  @IsEnum(HvacJobType)
  jobType?: HvacJobType;

  @IsOptional()
  @IsEnum(HvacJobPriority)
  priority?: HvacJobPriority;

  @IsString()
  complaint!: string;

  @IsOptional()
  @IsEnum(HvacJobStatus)
  status?: HvacJobStatus;

  @IsOptional()
  @IsString()
  officeNotes?: string;
}

export class UpdateHvacJobDto {
  @IsOptional()
  @IsString()
  equipmentId?: string;

  @IsOptional()
  @IsString()
  assignedUserId?: string;

  @IsOptional()
  @IsISO8601()
  scheduledStart?: string;

  @IsOptional()
  @IsISO8601()
  scheduledEnd?: string | null;

  @IsOptional()
  @IsEnum(HvacJobPriority)
  priority?: HvacJobPriority;

  @IsOptional()
  @IsString()
  complaint?: string;

  @IsOptional()
  @IsEnum(HvacJobStatus)
  status?: HvacJobStatus;

  @IsOptional()
  @IsString()
  officeNotes?: string;

  @IsOptional()
  @IsString()
  techNotes?: string;

  /** Optimistic concurrency for offline sync; rejects with 409 when job changed on server. */
  @IsOptional()
  @IsISO8601()
  ifMatchUpdatedAt?: string;
}