import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { logger } from '../config/logger';

// Create reusable transporter
const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_SECURE,
  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
  },
});

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export const sendEmail = async (options: EmailOptions): Promise<void> => {
  try {
    const info = await transporter.sendMail({
      from: `"${env.EMAIL_FROM_NAME}" <${env.EMAIL_FROM}>`,
      replyTo: env.EMAIL_REPLY_TO,
      to: options.to,
      subject: options.subject,
      text: options.text || options.html.replace(/<[^>]*>/g, ''),
      html: options.html,
    });

    logger.info({ messageId: info.messageId }, 'Email sent successfully');
  } catch (error) {
    logger.error({ error }, 'Failed to send email');
    throw error;
  }
};

export const sendInvitationEmail = async (
  email: string,
  workspaceName: string,
  invitationToken: string,
  inviterName: string
): Promise<void> => {
  const invitationUrl = `${env.APP_URL}/accept-invitation?token=${invitationToken}`;
  
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Workspace Invitation</title>
      </head>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #4F46E5;">You've been invited to join ${workspaceName}</h2>
          <p>Hi there,</p>
          <p><strong>${inviterName}</strong> has invited you to join the workspace <strong>${workspaceName}</strong> on SmartCRM.</p>
          <p>Click the button below to accept the invitation and create your account:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${invitationUrl}" 
               style="background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
              Accept Invitation
            </a>
          </div>
          <p>Or copy and paste this link into your browser:</p>
          <p style="color: #666; font-size: 12px; word-break: break-all;">${invitationUrl}</p>
          <p style="margin-top: 30px; color: #666; font-size: 12px;">
            This invitation will expire in 7 days. If you didn't expect this invitation, you can safely ignore this email.
          </p>
        </div>
      </body>
    </html>
  `;

  await sendEmail({
    to: email,
    subject: `Invitation to join ${workspaceName} on SmartCRM`,
    html,
  });
};

export const sendVerificationEmail = async (
  email: string,
  verificationToken: string,
  userName?: string
): Promise<void> => {
  const verificationUrl = `${env.APP_URL}/verify-email?token=${verificationToken}`;
  const { emailVerificationTemplate } = await import('./email-templates');
  
  const html = emailVerificationTemplate(verificationUrl, userName);

  await sendEmail({
    to: email,
    subject: 'Verify your email address - SmartCRM',
    html,
  });
};

export const sendResendVerificationEmail = async (
  email: string,
  verificationToken: string,
  userName?: string
): Promise<void> => {
  const verificationUrl = `${env.APP_URL}/verify-email?token=${verificationToken}`;
  const { resendVerificationTemplate } = await import('./email-templates');
  
  const html = resendVerificationTemplate(verificationUrl, userName);

  await sendEmail({
    to: email,
    subject: 'Verify your email address - SmartCRM',
    html,
  });
};

