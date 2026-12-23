import { IsOptional, IsString } from 'class-validator';

export class CreateHvacLocationDto {
  @IsString()
  address1!: string;

  @IsOptional()
  @IsString()
  address2?: string;

  @IsString()
  city!: string;

  @IsString()
  state!: string;

  @IsString()
  postalCode!: string;

  @IsOptional()
  @IsString()
  accessNotes?: string;
}

export class UpdateHvacLocationDto extends CreateHvacLocationDto {}