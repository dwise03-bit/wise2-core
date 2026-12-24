import { HvacApprovalDecision } from '@prisma/client';
import { IsEnum, IsISO8601, IsString } from 'class-validator';

export class CreateApprovalLinkDto {
  @IsISO8601()
  expiresAt!: string;
}

export class PublicApprovalDto {
  @IsString()
  optionId!: string;

  @IsEnum(HvacApprovalDecision)
  decision!: HvacApprovalDecision;

  @IsString()
  signerName!: string;

  @IsString()
  signaturePng!: string;
}

export class StaffApprovalDto extends PublicApprovalDto {}