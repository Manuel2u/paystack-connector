import { IsString } from 'class-validator';

export class FinalizeTransferDto {
  @IsString()
  transfer_code: string;

  @IsString()
  otp: string;

  @IsString()
  api_key: string;
}
