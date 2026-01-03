import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
 
const supabaseUrl   = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey    = process.env.SUPABASE_SERVICE_ROLE_KEY;   // ← 換成 Service Role Key
const bucket        = "uploads";  // 如果你改叫 images，也同步改這裡
 
export async function POST(req) {
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json(
      { success: false, error: "Supabase credentials missing" },
      { status: 500 }
    );
  }
 
  // ✅ 用 Service Role Key，並關閉持久化 session（不要產生 cookie）
  const supabase = createClient(
    supabaseUrl,
    serviceKey,
    { auth: { persistSession: false } }
  );
 
  try {
    const formData = await req.formData();
    const file = formData.get("file");
 
    if (!file || typeof file === "string") {
      return NextResponse.json(
        { success: false, error: "No file uploaded" },
        { status: 400 }
      );
    }
 
    const buffer   = Buffer.from(await file.arrayBuffer());
    const fileName = `${Date.now()}_${file.name}`;
 
    // 上傳
    const { data, error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(fileName, buffer, {
        contentType: file.type,
        upsert: true,          // 如不需覆蓋可改 false
      });
 
    if (uploadError) {
      console.error(uploadError);
      return NextResponse.json(
        { success: false, error: uploadError.message },
        { status: 500 }
      );
    }
 
    // 取公開 URL
    const { data: urlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(data.path);
 
    return NextResponse.json(
      { success: true, url: urlData.publicUrl },
      { status: 200 }
    );
 
  } catch (err) {
    console.error("upload error:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Upload failed" },
      { status: 500 }
    );
  }
}