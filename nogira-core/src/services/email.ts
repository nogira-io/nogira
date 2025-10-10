import nodemailer from 'nodemailer';
import prisma from '../prisma.js';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

async function getTransporter() {
  const settings = await prisma.instanceSettings.findUnique({
    where: { id: 'INSTANCE' },
    select: {
      smtpEnabled: true,
      smtpHost: true,
      smtpPort: true,
      smtpUsername: true,
      smtpPassword: true,
      smtpSecure: true,
      fromEmail: true,
      fromName: true,
      replyToEmail: true,
    },
  });

  if (!settings?.smtpEnabled || !settings.smtpHost || !settings.smtpPort || !settings.smtpUsername || !settings.smtpPassword) {
    throw new Error('SMTP is not configured or enabled');
  }

  return nodemailer.createTransport({
    host: settings.smtpHost,
    port: settings.smtpPort,
    secure: settings.smtpSecure || false,
    auth: {
      user: settings.smtpUsername,
      pass: settings.smtpPassword,
    },
  });
}

export async function sendEmail(options: EmailOptions): Promise<boolean> {
  try {
    const settings = await prisma.instanceSettings.findUnique({
      where: { id: 'INSTANCE' },
      select: {
        fromEmail: true,
        fromName: true,
        replyToEmail: true,
      },
    });

    const transporter = await getTransporter();

    const mailOptions: any = {
      from: settings?.fromName
        ? `"${settings.fromName}" <${settings.fromEmail}>`
        : settings?.fromEmail || 'noreply@nogira.local',
      to: options.to,
      subject: options.subject,
      text: options.text || '',
      html: options.html,
    };

    // Only add replyTo if it's not null/undefined
    if (settings?.replyToEmail || settings?.fromEmail) {
      mailOptions.replyTo = settings?.replyToEmail || settings?.fromEmail;
    }

    const info = await transporter.sendMail(mailOptions);
    console.log(`[EMAIL] Message sent to ${options.to}: ${info?.messageId || 'unknown'}`);
    return true;
  } catch (error) {
    console.error(`[EMAIL] Failed to send email to ${options.to}:`, error);
    return false;
  }
}

export async function sendActivationEmail(email: string, token: string, tokenTTLHours: number): Promise<boolean> {
  const activationLink = `${process.env.FRONTEND_URL || 'http://localhost:3003'}/activate/${token}`;
  const expiryText = tokenTTLHours === 1 ? '1 hour' : `${tokenTTLHours} hours`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Activate Your NoGira Account</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f9fafb;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f9fafb; padding: 40px 0;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
              <tr>
                <td style="padding: 40px 40px 20px 40px;">
                  <h1 style="margin: 0; font-size: 24px; font-weight: 600; color: #111827;">Welcome to NoGira!</h1>
                </td>
              </tr>
              <tr>
                <td style="padding: 0 40px 20px 40px;">
                  <p style="margin: 0 0 16px 0; font-size: 16px; line-height: 24px; color: #374151;">
                    Your NoGira account has been created. To activate your account and set your password, please click the button below:
                  </p>
                </td>
              </tr>
              <tr>
                <td style="padding: 0 40px 30px 40px;" align="center">
                  <a href="${activationLink}" style="display: inline-block; padding: 14px 28px; background-color: #111827; color: #ffffff; text-decoration: none; border-radius: 8px; font-size: 16px; font-weight: 500;">
                    Activate Account
                  </a>
                </td>
              </tr>
              <tr>
                <td style="padding: 0 40px 20px 40px;">
                  <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 20px; color: #6b7280;">
                    Or copy and paste this link into your browser:
                  </p>
                  <p style="margin: 0; font-size: 13px; line-height: 20px; color: #6b7280; word-break: break-all;">
                    <a href="${activationLink}" style="color: #3b82f6; text-decoration: none;">${activationLink}</a>
                  </p>
                </td>
              </tr>
              <tr>
                <td style="padding: 20px 40px 40px 40px; border-top: 1px solid #e5e7eb;">
                  <p style="margin: 0; font-size: 13px; line-height: 20px; color: #9ca3af;">
                    This activation link will expire in <strong>${expiryText}</strong>. If you didn't request this account, please ignore this email.
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding: 20px 0;">
            <p style="margin: 0; font-size: 12px; color: #9ca3af;">
              © ${new Date().getFullYear()} NoGira. All rights reserved.
            </p>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const text = `
Welcome to NoGira!

Your NoGira account has been created. To activate your account and set your password, please visit the following link:

${activationLink}

This activation link will expire in ${expiryText}.

If you didn't request this account, please ignore this email.

© ${new Date().getFullYear()} NoGira. All rights reserved.
  `.trim();

  return sendEmail({
    to: email,
    subject: 'Activate Your NoGira Account',
    html,
    text,
  });
}

export async function sendPasswordResetEmail(email: string, token: string, tokenTTLHours: number): Promise<boolean> {
  const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:3003'}/reset-password/${token}`;
  const expiryText = tokenTTLHours === 1 ? '1 hour' : `${tokenTTLHours} hours`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Reset Your NoGira Password</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f9fafb;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f9fafb; padding: 40px 0;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
              <tr>
                <td style="padding: 40px 40px 20px 40px;">
                  <h1 style="margin: 0; font-size: 24px; font-weight: 600; color: #111827;">Reset Your Password</h1>
                </td>
              </tr>
              <tr>
                <td style="padding: 0 40px 20px 40px;">
                  <p style="margin: 0 0 16px 0; font-size: 16px; line-height: 24px; color: #374151;">
                    A password reset was requested for your NoGira account. Click the button below to reset your password:
                  </p>
                </td>
              </tr>
              <tr>
                <td style="padding: 0 40px 30px 40px;" align="center">
                  <a href="${resetLink}" style="display: inline-block; padding: 14px 28px; background-color: #111827; color: #ffffff; text-decoration: none; border-radius: 8px; font-size: 16px; font-weight: 500;">
                    Reset Password
                  </a>
                </td>
              </tr>
              <tr>
                <td style="padding: 0 40px 20px 40px;">
                  <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 20px; color: #6b7280;">
                    Or copy and paste this link into your browser:
                  </p>
                  <p style="margin: 0; font-size: 13px; line-height: 20px; color: #6b7280; word-break: break-all;">
                    <a href="${resetLink}" style="color: #3b82f6; text-decoration: none;">${resetLink}</a>
                  </p>
                </td>
              </tr>
              <tr>
                <td style="padding: 20px 40px 40px 40px; border-top: 1px solid #e5e7eb;">
                  <p style="margin: 0; font-size: 13px; line-height: 20px; color: #9ca3af;">
                    This reset link will expire in <strong>${expiryText}</strong>. If you didn't request a password reset, please ignore this email.
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding: 20px 0;">
            <p style="margin: 0; font-size: 12px; color: #9ca3af;">
              © ${new Date().getFullYear()} NoGira. All rights reserved.
            </p>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const text = `
Reset Your NoGira Password

A password reset was requested for your NoGira account. To reset your password, please visit the following link:

${resetLink}

This reset link will expire in ${expiryText}.

If you didn't request a password reset, please ignore this email.

© ${new Date().getFullYear()} NoGira. All rights reserved.
  `.trim();

  return sendEmail({
    to: email,
    subject: 'Reset Your NoGira Password',
    html,
    text,
  });
}

