import { Module } from '@nestjs/common';
import { PaystackModule } from './paystack/paystack.module';

@Module({
  imports: [PaystackModule],
})
export class AppModule {}
