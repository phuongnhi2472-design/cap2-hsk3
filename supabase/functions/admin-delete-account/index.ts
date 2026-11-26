import { createClient } from "@supabase/supabase-js";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const respond = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return respond({ error: "Method not allowed" }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) return respond({ error: "Thiếu cấu hình Supabase trên máy chủ." }, 500);

    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return respond({ error: "Bạn chưa đăng nhập." }, 401);

    const authClient = createClient(url, anonKey);
    const { data: { user }, error: authError } = await authClient.auth.getUser(authorization.slice(7));
    if (authError || !user) return respond({ error: "Phiên đăng nhập không hợp lệ." }, 401);

    const admin = createClient(url, serviceKey);
    const { data: caller, error: callerError } = await admin.from("profiles")
      .select("role, is_active").eq("id", user.id).single();
    if (callerError || caller?.role !== "ADMIN" || caller.is_active !== true) {
      return respond({ error: "Bạn không có quyền xóa tài khoản." }, 403);
    }

    let body: { account_code?: unknown };
    try { body = await req.json(); } catch { return respond({ error: "Dữ liệu không hợp lệ." }, 400); }
    if (typeof body.account_code !== "string" || !body.account_code.trim()) {
      return respond({ error: "Thiếu mã tài khoản." }, 400);
    }

    const { data: target, error: lookupError } = await admin.from("profiles")
      .select("id, role").eq("account_code", body.account_code.trim()).maybeSingle();
    if (lookupError) return respond({ error: "Không thể kiểm tra tài khoản." }, 500);
    if (!target) return respond({ error: "Tài khoản không còn tồn tại." }, 404);
    if (target.id === user.id || target.role === "ADMIN") {
      return respond({ error: "Không thể xóa tài khoản quản trị." }, 403);
    }

    // Database foreign keys must be configured to cascade for a hard delete.
    const { error: deleteError } = await admin.auth.admin.deleteUser(target.id);
    if (deleteError) {
      console.error("admin-delete-account", deleteError);
      return respond({ error: `Không thể xóa tài khoản trong Supabase: ${deleteError.message}` }, 409);
    }

    // Some projects do not cascade auth.users -> public.profiles.
    const { data: remaining, error: checkError } = await admin.from("profiles")
      .select("id").eq("id", target.id).maybeSingle();
    if (checkError) return respond({ error: "Đã xóa đăng nhập nhưng không kiểm tra được hồ sơ. Hãy kiểm tra Supabase." }, 500);
    if (remaining) {
      const { error: profileError } = await admin.from("profiles").delete().eq("id", target.id);
      if (profileError) {
        console.error("admin-delete-account profile", profileError);
        return respond({ error: "Đã xóa đăng nhập nhưng chưa xóa được hồ sơ do dữ liệu liên quan. Hãy kiểm tra Supabase." }, 409);
      }
    }
    return respond({ success: true });
  } catch (error) {
    console.error("admin-delete-account unexpected error", error);
    return respond({ error: "Không thể xóa tài khoản." }, 500);
  }
});
