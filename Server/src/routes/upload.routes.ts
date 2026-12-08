import { Router } from "express";
import { requireAuth, requireAdmin } from "../middlewares/auth.js";
import { uploadImage } from "../middlewares/uoload.js";
import { uploadToCloudinary } from "../utils/cloudnary.js";

const router = Router () ;

router.post("/image", requireAuth, requireAdmin, (req, res) => {
    uploadImage.single("image")(req, res, async (err) => {
        if (err) {
            res.status(400).json({ message: err.message});
            return;
        }
        if (!req.file) {
            res.status(400).json({ message: "please choose an image" });
            return;
        }

        try{
            const imageUrl = await uploadToCloudinary(req.file.buffer);
            res.status(201).json({ imageUrl });
        } catch {
            res.status(500).json({ message : "Image upload failed" });
        }
    });
});

export default router;
