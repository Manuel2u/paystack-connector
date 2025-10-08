import { IsString, IsNumber, IsOptional, Min } from 'class-validator';

export class MomoCollectionDto {
  @IsNumber()
  @Min(1)
  amount: number;

  @IsString()
  currency: string;

  @IsString()
  network: string;

  @IsString()
  phone: string;

  @IsOptional()
  @IsString()
  reference?: string;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsString()
  api_key: string;
}
