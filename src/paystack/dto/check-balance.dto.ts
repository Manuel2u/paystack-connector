import { IsString } from 'class-validator';

export class CheckBalanceDto {
  @IsString()
  api_key: string;
}
