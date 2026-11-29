import { describe, it, expect } from 'vitest';
import { isOtpCode } from '../src/services/otpService.js';

describe('OTP helpers', () => {
  it('detects 6-digit OTP', () => {
    expect(isOtpCode('123456')).toBe(true);
    expect(isOtpCode('password')).toBe(false);
  });
});
