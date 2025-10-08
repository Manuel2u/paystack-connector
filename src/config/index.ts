import { config } from 'dotenv';
config();

export const CREDENTIALS = process.env.CREDENTIALS === 'true';

export const { NODE_ENV, PORT, PAYSTACK_SECRET_KEY, API_SECRET_KEY } =
  process.env;
