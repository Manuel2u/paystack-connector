import { Controller, Post, Get, Body, Query, UseGuards } from '@nestjs/common';
import { PaystackService } from './paystack.service';
import { MomoCollectionDto } from './dto/momo-collection.dto';
import { MomoPayoutDto } from './dto/momo-payout.dto';
import { BankPayoutDto } from './dto/bank-payout.dto';
import { VerifyTransactionDto } from './dto/verify-transaction.dto';
import { CheckBalanceDto } from './dto/check-balance.dto';
import { VerifyAccountDto } from './dto/verify-account.dto';
import { FinalizeTransferDto } from './dto/finalize-transfer.dto';
import { ApiKeyGuard } from './guards/api.guard';

@Controller('paystack')
@UseGuards(ApiKeyGuard)
export class PaystackController {
  constructor(private readonly paystackService: PaystackService) {}

  @Post('momo/collect')
  async collectMomo(@Body() data: MomoCollectionDto) {
    return this.paystackService.collectMomo(data);
  }

  @Post('momo/payout')
  async momoTransfer(@Body() data: MomoPayoutDto) {
    return this.paystackService.momoTransfer(data);
  }

  @Post('bank/payout')
  async bankTransfer(@Body() data: BankPayoutDto) {
    return this.paystackService.bankTransfer(data);
  }

  @Post('bank/verify-account')
  async verifyAccount(@Body() data: VerifyAccountDto) {
    return this.paystackService.verifyAccount(data);
  }

  @Get('banks')
  async listBanks(
    @Query('api_key') apiKey: string,
    @Query('country') country = 'ghana',
    @Query('type') type?: 'nuban' | 'mobile_money',
  ) {
    return this.paystackService.listBanks(apiKey, country, type);
  }

  @Post('transaction/verify')
  async verifyTransaction(@Body() data: VerifyTransactionDto) {
    return this.paystackService.verifyTransaction(data);
  }

  @Post('balance/check')
  async checkBalance(@Body() data: CheckBalanceDto) {
    return this.paystackService.checkBalance(data);
  }

  @Post('transfer/finalize')
  async finalizeTransfer(@Body() data: FinalizeTransferDto) {
    return this.paystackService.finalizeTransfer(data);
  }

  @Post('transfer/resend-otp')
  async resendTransferOtp(
    @Body() data: { transfer_code: string; api_key: string },
  ) {
    return this.paystackService.resendTransferOtp(
      data.transfer_code,
      data.api_key,
    );
  }
}
