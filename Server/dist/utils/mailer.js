import nodemailer from "nodemailer";
export const sendOtpEmail = async (to, code) => {
    const transporter = nodemailer.createTransport({
        host: process.env.MAIL_HOST,
        port: Number(process.env.MAIL_PORT),
        auth: {
            user: process.env.MAIL_USER,
            pass: process.env.MAIL_PASS,
        },
    });
    await transporter.sendMail({
        from: process.env.MAIL_FROM,
        to,
        subject: "Your BajarX login code",
        text: `Your verification code is ${code}. It expires in 5 minutes. If this wasn't you, ignore this email.`,
    });
};
