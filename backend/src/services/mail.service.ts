import emailjs from "@emailjs/nodejs";
require("dotenv").config();


export const sendMail = async (
  templateId: string,
  templateParams: Record<string, string>,
): Promise<void> => {
  await emailjs.send(
    process.env.EMAILJS_SERVICE_ID!,
    templateId,
    templateParams,
    {
      publicKey: process.env.EMAILJS_PUBLIC_KEY!,
      privateKey: process.env.EMAILJS_PRIVATE_KEY!,
    },
  );
};

export const sendOtpEmail = async (
  to: string,
  otp: string,
): Promise<void> => {
  await sendMail(process.env.EMAILJS_TEMPLATE_ID!, {
    email: to,
    otp,
  });
};