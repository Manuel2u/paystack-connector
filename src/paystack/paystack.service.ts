import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';

import { logger } from '../utils/logger';
import { MomoCollectionDto } from './dto/momo-collection.dto';
import {
  BalanceResponse,
  PaystackResponse,
  TransactionSource,
} from './interfaces/paystack.interface';
import { MomoPayoutDto } from './dto/momo-payout.dto';
import { BankPayoutDto } from './dto/bank-payout.dto';
import { VerifyTransactionDto } from './dto/verify-transaction.dto';
import { CheckBalanceDto } from './dto/check-balance.dto';
import { VerifyAccountDto } from './dto/verify-account.dto';
import { FinalizeTransferDto } from './dto/finalize-transfer.dto';

@Injectable()
export class PaystackService {
  private createPaystackClient(apiKey: string): AxiosInstance {
    return axios.create({
      baseURL: 'https://api.paystack.co',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });
  }

  public async collectMomo(data: MomoCollectionDto): Promise<PaystackResponse> {
    try {
      const paystack = this.createPaystackClient(data.api_key);

      const payload = {
        email: 'customer@email.com',
        amount: data.amount * 100,
        currency: data.currency,
        mobile_money: {
          phone: data.phone,
          provider: data.network.toLowerCase(),
        },
        reference: data.reference || this.generateReference(),
        metadata: {
          reason: data.reason || 'Mobile Money Collection',
        },
      };

      const response = await paystack.post('/charge', payload);

      logger.info({
        message: 'Mobile money collection initiated',
        reference: payload.reference,
        amount: data.amount,
        network: data.network,
      });

      return response.data;
    } catch (error: any) {
      logger.error({
        message: 'Error collecting mobile money',
        error: error?.response?.data,
      });
      throw new HttpException(
        error?.response?.data?.message || 'Failed to collect mobile money',
        error?.response?.status || HttpStatus.BAD_REQUEST,
      );
    }
  }

  public async momoTransfer(data: MomoPayoutDto): Promise<PaystackResponse> {
    try {
      const paystack = this.createPaystackClient(data.api_key);

      const recipientPayload = {
        type: 'mobile_money',
        name: data.accountName,
        account_number: data.accountNumber,
        bank_code: this.getMomoProviderCode(data.network),
        currency: data.currency,
        metadata: {
          id: data.id,
          network: data.network,
        },
      };

      const recipientResponse = await paystack.post(
        '/transferrecipient',
        recipientPayload,
      );
      const recipientCode = recipientResponse.data.data.recipient_code;

      logger.info({
        message: 'Transfer recipient created',
        recipientCode,
      });

      const transferPayload = {
        source: 'balance',
        amount: data.amount * 100,
        recipient: recipientCode,
        reason: data.reason || 'Mobile Money Payout',
        reference: data.reference || this.generateReference(),
        currency: data.currency,
      };

      const transferResponse = await paystack.post(
        '/transfer',
        transferPayload,
      );

      logger.info({
        message: 'Mobile money transfer initiated',
        transferCode: transferResponse.data.data.transfer_code,
        amount: data.amount,
        network: data.network,
      });

      return transferResponse.data;
    } catch (error: any) {
      logger.error({
        message: 'Error processing mobile money transfer',
        error: error?.response?.data,
      });
      throw new HttpException(
        error?.response?.data?.message ||
          'Failed to process mobile money transfer',
        error?.response?.status || HttpStatus.BAD_REQUEST,
      );
    }
  }

  public async bankTransfer(data: BankPayoutDto): Promise<PaystackResponse> {
    try {
      const paystack = this.createPaystackClient(data.api_key);

      const verificationResponse = await paystack.get('/bank/resolve', {
        params: {
          account_number: data.accountNumber,
          bank_code: data.bankCode,
        },
      });

      logger.info({
        message: 'Account verified',
        accountName: verificationResponse.data.data.account_name,
      });

      const recipientPayload = {
        type: 'nuban',
        name: data.accountName,
        account_number: data.accountNumber,
        bank_code: data.bankCode,
        currency: data.currency,
        metadata: {
          id: data.id,
        },
      };

      const recipientResponse = await paystack.post(
        '/transferrecipient',
        recipientPayload,
      );
      const recipientCode = recipientResponse.data.data.recipient_code;

      logger.info({
        message: 'Transfer recipient created',
        recipientCode,
      });

      const transferPayload = {
        source: 'balance',
        amount: data.amount * 100,
        recipient: recipientCode,
        reason: data.reason || 'Bank Payout',
        reference: data.reference || this.generateReference(),
        currency: data.currency,
      };

      const transferResponse = await paystack.post(
        '/transfer',
        transferPayload,
      );

      logger.info({
        message: 'Bank transfer initiated',
        transferCode: transferResponse.data.data.transfer_code,
        amount: data.amount,
        bankCode: data.bankCode,
      });

      return transferResponse.data;
    } catch (error: any) {
      logger.error({
        message: 'Error processing bank transfer',
        error: error?.response?.data,
      });
      throw new HttpException(
        error?.response?.data?.message || 'Failed to process bank transfer',
        error?.response?.status || HttpStatus.BAD_REQUEST,
      );
    }
  }

  public async verifyTransaction(data: VerifyTransactionDto): Promise<{
    transaction: any;
    source: TransactionSource;
  }> {
    try {
      const paystack = this.createPaystackClient(data.api_key);

      const response = await paystack.get(
        `/transaction/verify/${data.reference}`,
      );
      const transaction = response.data.data;

      const source = this.determineTransactionSource(transaction);

      logger.info({
        message: 'Transaction verified',
        reference: data.reference,
        status: transaction.status,
        source: source.type,
      });

      return {
        transaction: response.data,
        source,
      };
    } catch (error: any) {
      logger.error({
        message: 'Error verifying transaction',
        reference: data.reference,
        error: error?.response?.data,
      });
      throw new HttpException(
        error?.response?.data?.message || 'Failed to verify transaction',
        error?.response?.status || HttpStatus.BAD_REQUEST,
      );
    }
  }

  public async checkBalance(data: CheckBalanceDto): Promise<BalanceResponse[]> {
    try {
      const paystack = this.createPaystackClient(data.api_key);

      const response = await paystack.get('/balance');

      logger.info({
        message: 'Balance checked',
        balances: response.data.data,
      });

      return response.data.data.map((balance: any) => ({
        currency: balance.currency,
        balance: balance.balance / 100,
      }));
    } catch (error: any) {
      logger.error({
        message: 'Error checking balance',
        error: error?.response?.data,
      });
      throw new HttpException(
        error?.response?.data?.message || 'Failed to check balance',
        error?.response?.status || HttpStatus.BAD_REQUEST,
      );
    }
  }

  public async verifyAccount(
    data: VerifyAccountDto,
  ): Promise<PaystackResponse> {
    try {
      const paystack = this.createPaystackClient(data.api_key);

      const response = await paystack.get('/bank/resolve', {
        params: {
          account_number: data.account_number,
          bank_code: data.bank_code,
          account_type: data.account_type,
        },
      });

      logger.info({
        message: 'Account verified',
        accountName: response.data.data.account_name,
      });

      return response.data;
    } catch (error: any) {
      logger.error({
        message: 'Error verifying account',
        error: error?.response?.data,
      });
      throw new HttpException(
        error?.response?.data?.message || 'Failed to verify account',
        error?.response?.status || HttpStatus.BAD_REQUEST,
      );
    }
  }

  public async listBanks(
    apiKey: string,
    country = 'ghana',
    type?: 'nuban' | 'mobile_money',
  ): Promise<PaystackResponse> {
    try {
      const paystack = this.createPaystackClient(apiKey);

      const params: any = { country };
      if (type) params.type = type;

      const response = await paystack.get('/bank', { params });

      logger.info({
        message: 'Banks fetched',
        count: response.data.data.length,
        country,
        type,
      });

      return response.data;
    } catch (error: any) {
      logger.error({
        message: 'Error fetching banks',
        error: error?.response?.data,
      });
      throw new HttpException(
        error?.response?.data?.message || 'Failed to fetch banks',
        error?.response?.status || HttpStatus.BAD_REQUEST,
      );
    }
  }

  private determineTransactionSource(transaction: any): TransactionSource {
    const channel = transaction.channel?.toLowerCase() || '';
    const authorization = transaction.authorization || {};

    if (
      channel.includes('mobile_money') ||
      authorization.channel === 'mobile_money'
    ) {
      return {
        type: 'mobile_money',
        channel: authorization.mobile_money_provider || channel,
        details: {
          phone: authorization.mobile_money_number,
          provider: authorization.mobile_money_provider,
        },
      };
    }

    if (channel === 'card' || authorization.channel === 'card') {
      return {
        type: 'card',
        channel: authorization.card_type || 'card',
        details: {
          last4: authorization.last4,
          exp_month: authorization.exp_month,
          exp_year: authorization.exp_year,
          bank: authorization.bank,
          brand: authorization.brand,
        },
      };
    }

    if (channel === 'bank' || authorization.channel === 'bank') {
      return {
        type: 'bank',
        channel: 'bank',
        details: {
          account_name: authorization.account_name,
        },
      };
    }

    if (channel === 'ussd') {
      return {
        type: 'ussd',
        channel: 'ussd',
        details: {},
      };
    }

    if (channel === 'qr') {
      return {
        type: 'qr',
        channel: 'qr',
        details: {},
      };
    }

    if (channel === 'bank_transfer') {
      return {
        type: 'bank_transfer',
        channel: 'bank_transfer',
        details: {},
      };
    }

    return {
      type: 'card',
      channel: channel || 'unknown',
      details: authorization,
    };
  }

  private getMomoProviderCode(network: string): string {
    const providers: Record<string, string> = {
      mtn: 'MTN',
      airtel: 'ATL',
      vodafone: 'VOD',
      tigo: 'TGO',
    };

    return providers[network.toLowerCase()] || network.toUpperCase();
  }

  private generateReference(): string {
    return `PSTK_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  public async finalizeTransfer(
    data: FinalizeTransferDto,
  ): Promise<PaystackResponse> {
    try {
      const paystack = this.createPaystackClient(data.api_key);

      const payload = {
        transfer_code: data.transfer_code,
        otp: data.otp,
      };

      const response = await paystack.post(
        '/transfer/finalize_transfer',
        payload,
      );

      logger.info({
        message: 'Transfer finalized',
        transferCode: data.transfer_code,
        status: response.data.data.status,
      });

      return response.data;
    } catch (error: any) {
      logger.error({
        message: 'Error finalizing transfer',
        transferCode: data.transfer_code,
        error: error?.response?.data,
      });
      throw new HttpException(
        error?.response?.data?.message || 'Failed to finalize transfer',
        error?.response?.status || HttpStatus.BAD_REQUEST,
      );
    }
  }

  public async resendTransferOtp(
    transferCode: string,
    apiKey: string,
  ): Promise<PaystackResponse> {
    try {
      const paystack = this.createPaystackClient(apiKey);

      const payload = {
        transfer_code: transferCode,
        reason: 'resend_otp',
      };

      const response = await paystack.post('/transfer/resend_otp', payload);

      logger.info({
        message: 'Transfer OTP resent',
        transferCode,
      });

      return response.data;
    } catch (error: any) {
      logger.error({
        message: 'Error resending transfer OTP',
        transferCode,
        error: error?.response?.data,
      });
      throw new HttpException(
        error?.response?.data?.message || 'Failed to resend transfer OTP',
        error?.response?.status || HttpStatus.BAD_REQUEST,
      );
    }
  }
}
