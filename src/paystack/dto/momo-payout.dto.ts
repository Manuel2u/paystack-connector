import { IsString, IsNumber, IsOptional, Min } from 'class-validator';

export class MomoPayoutDto {
  @IsNumber()
  @Min(1)
  amount: number;

  @IsString()
  currency: string;

  @IsString()
  network: string;

  @IsString()
  accountNumber: string;

  @IsString()
  accountName: string;

  @IsString()
  id: string;

  @IsOptional()
  @IsString()
  reference?: string;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsString()
  api_key: string;
}
