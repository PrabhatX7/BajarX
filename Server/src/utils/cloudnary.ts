import { v2 as cloudinary } from "cloudinary";

export const uploadToCloudinary = (buffer: Buffer): Promise<string> => {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    });

    return new Promise(( resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder:"bajarx/products",
                resource_type: "image",
                allowed_formats: ["jpg", "png", "webp"],
                transformation: [{ width: 1000, crop: "limit" }],
            },
            (error, result) => {
                if (error || !result) {
                    reject(error ?? new Error ("Upload failed"));
                    return;
                }
                resolve(result.secure_url);
            }
        );
        stream.end(buffer);
    });
};