export const sendOtpEmail = async (to, code) => {
    const apiKey = process.env.BREVO_API_KEY;
    const senderEmail = process.env.MAIL_FROM_EMAIL;
    if (!apiKey || !senderEmail) {
        throw new Error("BREVO_API_KEY and MAIL_FROM_EMAIL must be set in .env");
    }
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
            "api-key": apiKey,
            "content-type": "application/json",
            accept: "application/json",
        },
        body: JSON.stringify({
            sender: {
                name: process.env.MAIL_FROM_NAME || "BajarX",
                email: senderEmail,
            },
            to: [{ email: to }],
            subject: "Your BajarX login code",
            textContent: `Your verification code is ${code}. It expires in 5 minutes. If this wasn't you, ignore this email.`,
            htmlContent: `<p>Your BajarX verification code is:</p>
<p style="font-size:28px;font-weight:bold;letter-spacing:4px">${code}</p>
<p>It expires in 5 minutes. If this wasn't you, ignore this email.</p>`,
        }),
    });
    if (!res.ok) {
        const detail = await res.text().catch(() => "");
        throw new Error(`Brevo error ${res.status}: ${detail}`);
    }
};
