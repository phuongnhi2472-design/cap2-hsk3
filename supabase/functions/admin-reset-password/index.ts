import { createClient } from "@supabase/supabase-js";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const authHeader = req.headers.get("Authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return jsonResponse({ error: "Bạn chưa đăng nhập." }, 401);
    }

    const accessToken = authHeader.replace("Bearer ", "");
    const authClient = createClient(supabaseUrl, anonKey);

    const {
      data: { user: caller },
      error: authError,
    } = await authClient.auth.getUser(accessToken);

    if (authError || !caller) {
      return jsonResponse({ error: "Phiên đăng nhập không hợp lệ." }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: callerProfile, error: profileError } = await adminClient
      .from("profiles")
      .select("role, is_active")
      .eq("id", caller.id)
      .single();

    if (
      profileError ||
      !callerProfile ||
      callerProfile.role !== "ADMIN" ||
      callerProfile.is_active !== true
    ) {
      return jsonResponse(
        { error: "Bạn không có quyền cấp lại mật khẩu." },
        403,
      );
    }

    const body = await req.json();
    const { account_code, password } = body;

    if (
      typeof account_code !== "string" ||
      !account_code.trim() ||
      typeof password !== "string" ||
      password.length < 6
    ) {
      return jsonResponse(
        { error: "Mã tài khoản hoặc mật khẩu không hợp lệ." },
        400,
      );
    }

    const { data: targetProfile, error: targetError } = await adminClient
      .from("profiles")
      .select("id, role")
      .eq("account_code", account_code.trim())
      .single();

    if (
      targetError ||
      !targetProfile ||
      !["TEACHER", "STUDENT"].includes(targetProfile.role)
    ) {
      return jsonResponse(
        { error: "Không tìm thấy tài khoản giáo viên hoặc học viên." },
        404,
      );
    }

    const { error: updateError } =
      await adminClient.auth.admin.updateUserById(
        targetProfile.id,
        { password },
      );

    if (updateError) {
      return jsonResponse(
        { error: `Không thể cập nhật mật khẩu: ${updateError.message}` },
        400,
      );
    }

    return jsonResponse({
      success: true,
      message: "Cấp lại mật khẩu thành công.",
      account_code: account_code.trim(),
    });
  } catch (error) {
    console.error("admin-reset-password error:", error);

    return jsonResponse(
      { error: "Đã xảy ra lỗi khi cấp lại mật khẩu." },
      500,
    );
  }
});