
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// export const sendEmail = async ({ to, subject, text, html }) => {
//   if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
//     throw new Error("SMTP credentials are missing");
//   }

//   const info = await transporter.sendMail({
//     from: process.env.EMAIL_FROM,
//     to,
//     subject,
//     text,
//     html,
//   });
  
//   if (
//   process.env.NODE_ENV === "development" &&
//   process.env.TEST_EMAIL_FAILURE === "true"
// ) {
//   throw new Error("Simulated email delivery failure");
// }

//   return info;
// };


export const sendEmail = async ({ to, subject, text, html }) => {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error("SMTP credentials are missing");
  }

  // Temporary email failure simulation for development testing
  // if (
  //   process.env.NODE_ENV === "development" &&
  //   process.env.TEST_EMAIL_FAILURE === "true"
  // ) {
  //   throw new Error("Simulated email delivery failure");
  // }

  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    text,
    html,
  });

  return info;
};

export default transporter;
