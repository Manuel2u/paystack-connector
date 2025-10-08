import { IsString, IsOptional } from 'class-validator';

export class VerifyAccountDto {
  @IsString()
  account_number!: string;

  @IsString()
  bank_code!: string;

  @IsString()
  api_key: string;

  @IsOptional()
  @IsString()
  account_type?: string;
}
