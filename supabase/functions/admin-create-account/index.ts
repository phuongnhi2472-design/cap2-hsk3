import { createClient } from "@supabase/supabase-js";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return jsonResponse({ error: "Thiếu cấu hình Supabase trên máy chủ." }, 500);
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return jsonResponse({ error: "Bạn chưa đăng nhập." }, 401);
    }

    const authClient = createClient(supabaseUrl, anonKey);
    const { data: { user: caller }, error: authError } =
      await authClient.auth.getUser(authHeader.slice(7));
    if (authError || !caller) {
      return jsonResponse({ error: "Phiên đăng nhập không hợp lệ." }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: callerProfile, error: profileError } = await adminClient
      .from("profiles")
      .select("role, is_active")
      .eq("id", caller.id)
      .single();
    if (profileError || callerProfile?.role !== "ADMIN" || callerProfile.is_active !== true) {
      return jsonResponse({ error: "Bạn không có quyền cấp tài khoản." }, 403);
    }

    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return jsonResponse({ error: "Dữ liệu gửi lên không hợp lệ." }, 400);
    }

    const { account_code, full_name, email, password, role, phone } = body;
    if (
      typeof account_code !== "string" || !account_code.trim() ||
      typeof full_name !== "string" || !full_name.trim() ||
      typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== "string" || password.length < 6 ||
      (role !== "TEACHER" && role !== "STUDENT") ||
      (phone !== undefined && phone !== null && typeof phone !== "string")
    ) {
      return jsonResponse({ error: "Thông tin tài khoản không hợp lệ." }, 400);
    }

    const { data: existing, error: lookupError } = await adminClient
      .from("profiles")
      .select("id")
      .eq("account_code", account_code.trim())
      .maybeSingle();
    if (lookupError) return jsonResponse({ error: "Không thể kiểm tra mã tài khoản." }, 500);
    if (existing) return jsonResponse({ error: "Mã tài khoản đã tồn tại." }, 409);

    const { data: created, error: createError } = await adminClient.auth.admin.createUser({
      email: email.trim().toLowerCase(),
      password,
      email_confirm: true,
    });
    if (createError || !created.user) {
      return jsonResponse({ error: createError?.message || "Không thể tạo tài khoản Auth." }, 400);
    }

    const { error: insertError } = await adminClient.from("profiles").upsert({
      id: created.user.id,
      account_code: account_code.trim(),
      full_name: full_name.trim(),
      email: email.trim().toLowerCase(),
      role,
      phone: typeof phone === "string" && phone.trim() ? phone.trim() : null,
      is_active: true,
    }, { onConflict: "id" });

    if (insertError) {
      const { error: rollbackError } = await adminClient.auth.admin.deleteUser(created.user.id);
      if (rollbackError) console.error("Failed to roll back new Auth user", rollbackError);
      return jsonResponse({ error: "Không thể tạo hồ sơ tài khoản. Vui lòng kiểm tra cấu hình bảng profiles." }, 500);
    }

    return jsonResponse({ success: true, id: created.user.id, account_code: account_code.trim() }, 201);
  } catch (error) {
    console.error("admin-create-account error", error);
    return jsonResponse({ error: "Đã xảy ra lỗi khi cấp tài khoản." }, 500);
  }
});
