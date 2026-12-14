const nodemailer = require('nodemailer');

let cachedTransporter = null;
let cachedConfigSignature = '';

const getSmtpConfig = () => {
  const host = (process.env.BREVO_SMTP_HOST || 'smtp-relay.brevo.com').trim();
  const port = Number(process.env.BREVO_SMTP_PORT) || 587;
  const user = (process.env.BREVO_SMTP_USER || '').trim();
  const pass = (process.env.BREVO_SMTP_KEY || process.env.SMTP_KEY || '').trim();
  const fromEmail = (process.env.EMAIL_FROM || user || '').trim();
  const fromName = (process.env.EMAIL_FROM_NAME || 'Culinary Compass').trim();

  return { host, port, user, pass, fromEmail, fromName };
};

const isSmtpConfigured = (config = getSmtpConfig()) => {
  const isLocalHost = config.host === '127.0.0.1' || config.host === 'localhost';
  if (isLocalHost) {
    return Boolean(config.fromEmail);
  }
  return Boolean(config.host && config.port && config.user && config.pass && config.fromEmail);
};

const getTransporter = () => {
  const config = getSmtpConfig();
  if (!isSmtpConfigured(config)) {
    const err = new Error('Email service is not configured. Missing SMTP settings.');
    err.statusCode = 503;
    throw err;
  }

  const signature = `${config.host}:${config.port}:${config.user}:${config.fromEmail}`;
  if (cachedTransporter && cachedConfigSignature === signature) {
    return { transporter: cachedTransporter, config };
  }

  const transportOptions = {
    host: config.host,
    port: config.port,
    secure: config.port === 465,
  };

  if (config.user && config.pass) {
    transportOptions.auth = {
      user: config.user,
      pass: config.pass,
    };
  }

  // Allow local test SMTP relays without strict TLS verification when host is loopback
  if (config.host === '127.0.0.1' || config.host === 'localhost') {
    transportOptions.tls = { rejectUnauthorized: false };
  }

  cachedTransporter = nodemailer.createTransport(transportOptions);
  cachedConfigSignature = signature;

  return { transporter: cachedTransporter, config };
};

const verifySmtpConnection = async () => {
  const config = getSmtpConfig();
  if (!isSmtpConfigured(config)) {
    console.log('[SMTP] Verification skipped: Brevo SMTP credentials/sender not configured yet.');
    return false;
  }

  try {
    const { transporter } = getTransporter();
    await transporter.verify();
    console.log(`[SMTP] Connected to relay ${config.host}:${config.port}`);
    return true;
  } catch (err) {
    console.warn(`[SMTP] Relay verification warning: ${err.message}`);
    return false;
  }
};

const escapeHtml = (value) =>
  String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const buildEmailLayout = ({ title, greeting, intro, otp, expiryMinutes = 5, warningText, footerNote }) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:28px 16px;background-color:#f8fafc;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background-color:#ffffff;border-radius:18px;border:1px solid #e2e8f0;overflow:hidden;box-shadow:0 8px 24px rgba(15,23,42,0.06);">
          <tr>
            <td style="background-color:#0b172a;padding:24px 28px;text-align:left;">
              <div style="font-size:18px;font-weight:800;letter-spacing:0.4px;color:#ffffff;">
                CULINARY <span style="color:#10b981;">COMPASS</span>
              </div>
              <div style="font-size:11px;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;color:#94a3b8;margin-top:4px;">
                Smart Pantry &amp; Recipe Discovery System
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 12px 0;font-size:20px;font-weight:700;color:#0b172a;">${escapeHtml(title)}</h1>
              <p style="margin:0 0 12px 0;font-size:14px;line-height:1.6;color:#334155;">${escapeHtml(greeting)}</p>
              <p style="margin:0 0 22px 0;font-size:14px;line-height:1.6;color:#334155;">${escapeHtml(intro)}</p>

              <div style="background-color:#ecfdf5;border:1px solid #a7f3d0;border-radius:14px;padding:18px;text-align:center;margin:0 0 22px 0;">
                <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.4px;color:#047857;margin-bottom:8px;">
                  One-Time Verification Code
                </div>
                <div style="font-size:32px;font-weight:800;letter-spacing:8px;color:#0b172a;font-family:'Courier New',Courier,monospace;">
                  ${escapeHtml(otp)}
                </div>
                <div style="font-size:12px;font-weight:600;color:#065f46;margin-top:8px;">
                  Valid for ${expiryMinutes} minutes
                </div>
              </div>

              <div style="background-color:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:14px 16px;margin:0 0 18px 0;">
                <p style="margin:0;font-size:12.5px;line-height:1.55;color:#92400e;">
                  <strong>Security Notice:</strong> ${escapeHtml(warningText)}
                </p>
              </div>

              ${footerNote ? `<p style="margin:0;font-size:12.5px;line-height:1.55;color:#64748b;">${escapeHtml(footerNote)}</p>` : ''}
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 28px;text-align:center;">
              <p style="margin:0;font-size:11.5px;color:#64748b;">
                &copy; ${new Date().getFullYear()} Culinary Compass. Sent automatically for account security.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

const sendEmail = async ({ to, subject, html, text }) => {
  const { transporter, config } = getTransporter();
  await transporter.sendMail({
    from: `"${config.fromName}" <${config.fromEmail}>`,
    to,
    subject,
    html,
    text,
  });
};

const sendSignupOtpEmail = async ({ to, name, otp, expiresMinutes = 5 }) => {
  const safeName = name ? String(name).trim() : 'Chef';
  const subject = 'Verify Your Culinary Compass Account';
  const greeting = `Hello ${safeName},`;
  const intro =
    'Welcome to Culinary Compass! Enter the 6-digit verification code below to confirm your email address and activate your account.';
  const warningText =
    'Never share this verification code with anyone. Culinary Compass will never ask you for this code over chat or phone.';
  const footerNote =
    'If you did not try to create an account with this email address, you can safely ignore this message.';

  const html = buildEmailLayout({
    title: 'Verify Your Email Address',
    greeting,
    intro,
    otp,
    expiryMinutes: expiresMinutes,
    warningText,
    footerNote,
  });

  const text = [
    subject,
    '',
    greeting,
    intro,
    '',
    `Your verification code: ${otp}`,
    `This code expires in ${expiresMinutes} minutes.`,
    '',
    `Security Notice: ${warningText}`,
    footerNote,
  ].join('\n');

  await sendEmail({ to, subject, html, text });
};

const sendForgotPasswordOtpEmail = async ({ to, name, otp, expiresMinutes = 5 }) => {
  const safeName = name ? String(name).trim() : 'Chef';
  const subject = 'Culinary Compass Password Reset Verification';
  const greeting = `Hello ${safeName},`;
  const intro =
    'We received a request to reset your Culinary Compass password. Enter the 6-digit verification code below to continue.';
  const warningText =
    'Do not share this code with anyone. For your security, only use this code on the Culinary Compass password reset screen.';
  const footerNote =
    'If you did not request a password reset, you can safely ignore this email and your password will remain unchanged.';

  const html = buildEmailLayout({
    title: 'Password Reset Verification',
    greeting,
    intro,
    otp,
    expiryMinutes: expiresMinutes,
    warningText,
    footerNote,
  });

  const text = [
    subject,
    '',
    greeting,
    intro,
    '',
    `Your verification code: ${otp}`,
    `This code expires in ${expiresMinutes} minutes.`,
    '',
    `Security Notice: ${warningText}`,
    footerNote,
  ].join('\n');

  await sendEmail({ to, subject, html, text });
};

module.exports = {
  getSmtpConfig,
  isSmtpConfigured,
  verifySmtpConnection,
  sendSignupOtpEmail,
  sendForgotPasswordOtpEmail,
};
