import { OAuth2Client } from "google-auth-library";
export const verifyGoogleToken = async (credential) => {
    const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
    const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email || !payload.email_verified) {
        return null;
    }
    return {
        googleId: payload.sub,
        email: payload.email,
        name: payload.name ?? payload.email,
        avatar: payload.picture ?? null,
    };
};
