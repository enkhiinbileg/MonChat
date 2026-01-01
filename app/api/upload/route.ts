
import { NextRequest, NextResponse } from "next/server";
import { writeFile } from "fs/promises";
import path from "path";

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const file = formData.get("file") as File;

        if (!file) {
            return NextResponse.json({ error: "No file received." }, { status: 400 });
        }

        const buffer = Buffer.from(await file.arrayBuffer());
        const filename = Date.now() + "_" + file.name.replaceAll(" ", "_");
        const uploadDir = path.join(process.cwd(), "public/uploads");

        // Ensure uploads directory exists (in a real app, do this efficiently)
        // For now assume public/uploads might need creation or standard fs
        // Using simple approach:
        try {
            await writeFile(path.join(uploadDir, filename), buffer);
        } catch (e) {
            // Only for local logic, in production use S3 etc.
            // If dir doesn't exist, we might fail. 
            // We will assume 'public/uploads' exists or we should create it.
            // Let's rely on standard Next.js fs access.
            // If strict, we might need mkdir.
            const fs = await import("fs/promises");
            await fs.mkdir(uploadDir, { recursive: true });
            await writeFile(path.join(uploadDir, filename), buffer);
        }

        return NextResponse.json({ url: `/uploads/${filename}` });
    } catch (error) {
        console.error("Upload error:", error);
        return NextResponse.json({ error: "Upload failed." }, { status: 500 });
    }
}
