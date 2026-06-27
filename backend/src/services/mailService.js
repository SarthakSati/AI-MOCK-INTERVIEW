const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
  // Create transporter
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.mailtrap.io',
    port: process.env.SMTP_PORT || 2525,
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || ''
    }
  });

  // Define message
  const message = {
    from: `${process.env.FROM_NAME || 'AI Interview Prep'} <${process.env.FROM_EMAIL || 'noreply@aiinterview.com'}>`,
    to: options.email,
    subject: options.subject,
    text: options.message,
    html: options.html
  };

  // Send mail
  const info = await transporter.sendMail(message);
  console.log(`✉️ Mail sent: ${info.messageId}`);
};

module.exports = sendEmail;
