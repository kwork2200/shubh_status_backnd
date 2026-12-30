import env from '../config/env';
import { logger } from '../config/logger';

export interface SmsProvider {
  sendOtp(phone: string, otp: string): Promise<void>;
}

class ConsoleSmsProvider implements SmsProvider {
  async sendOtp(phone: string, otp: string): Promise<void> {
    if (env.nodeEnv !== 'production') {
      logger.warn({ phone, otp }, 'OTP generated (development SMS provider)');
    }
  }
}

class Msg91SmsProvider implements SmsProvider {
  async sendOtp(phone: string, otp: string): Promise<void> {
    const mobile = phone.replace(/^\+91/, '');
    const body = new URLSearchParams({
      authkey: env.sms.msg91AuthKey,
      mobiles: `91${mobile}`,
      otp,
      template_id: env.sms.msg91TemplateId,
    });
    const res = await fetch('https://control.msg91.com/api/v5/otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!res.ok) throw new Error(`MSG91 OTP failed: ${res.status}`);
  }
}

export const smsProvider: SmsProvider =
  env.sms.provider === 'msg91' ? new Msg91SmsProvider() : new ConsoleSmsProvider();
