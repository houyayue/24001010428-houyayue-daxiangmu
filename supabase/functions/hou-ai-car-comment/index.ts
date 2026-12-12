/*
姓名：侯雅月 | 学号：24001010428
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
功能：hou-ai-car-comment —— 后台管理员生成车型口碑评价并回填 hou_ai_comment
*/

const HOU_CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

const HOU_MODEL = "deepseek-ai/DeepSeek-V4-Flash";

function hou_json(hou_body: unknown, hou_status = 200): Response {
  return new Response(JSON.stringify(hou_body), {
    status: hou_status,
    headers: { ...HOU_CORS, "Content-Type": "application/json; charset=utf-8" }
  });
}

function hou_ok(hou_data: unknown) {
  return hou_json({ code: 0, message: "ok", data: hou_data });
}

function hou_unauthorized(hou_message = "未登录，请登录") {
  return hou_json({ code: 401, message: hou_message, data: null });
}

function hou_fail(hou_message: string, hou_code = 500) {
  return hou_json({ code: hou_code, message: hou_message, data: null });
}

async function hou_db(hou_path: string, hou_method = "GET", hou_body?: unknown): Promise<any> {
  const hou_url = Deno.env.get("SUPABASE_URL") || "";
  const hou_service_key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const hou_res = await fetch(hou_url + "/rest/v1/" + hou_path, {
    method: hou_method,
    headers: {
      apikey: hou_service_key,
      Authorization: "Bearer " + hou_service_key,
      "Content-Type": "application/json",
      Prefer: "return=representation"
    },
    body: hou_body ? JSON.stringify(hou_body) : undefined
  });
  const hou_text = await hou_res.text();
  if (!hou_res.ok) {
    console.error("[hou-ai-car-comment] 数据库请求失败", hou_path, hou_res.status, hou_text);
    throw new Error("数据库请求失败");
  }
  return hou_text ? JSON.parse(hou_text) : null;
}

async function hou_get_admin_user(hou_req: Request): Promise<any | null> {
  const hou_auth = hou_req.headers.get("Authorization") || "";
  const hou_token = hou_auth.replace(/^Bearer\s+/i, "").trim();
  if (!hou_token) {
    return null;
  }
  const hou_url = Deno.env.get("SUPABASE_URL") || "";
  try {
    const hou_res = await fetch(hou_url + "/auth/v1/user", {
      headers: {
        apikey: Deno.env.get("SUPABASE_ANON_KEY") || "",
        Authorization: "Bearer " + hou_token
      }
    });
    if (!hou_res.ok) {
      return null;
    }
    const hou_user = await hou_res.json();
    if (!hou_user || !hou_user.id) {
      return null;
    }
    if (hou_user.app_metadata && hou_user.app_metadata.hou_role === "admin") {
      return hou_user;
    }
    const hou_profiles = await hou_db("hou_profiles?hou_id=eq." + hou_user.id + "&select=hou_role");
    if (hou_profiles && hou_profiles[0] && hou_profiles[0].hou_role === "admin") {
      return hou_user;
    }
    return null;
  } catch (hou_error) {
    console.error("[hou-ai-car-comment] 校验管理员身份失败", hou_error);
    return null;
  }
}

Deno.serve(async (hou_req) => {
  if (hou_req.method === "OPTIONS") {
    return new Response("ok", { headers: HOU_CORS });
  }
  if (hou_req.method !== "POST") {
    return hou_fail("仅支持 POST 请求", 405);
  }

  try {
    const hou_admin = await hou_get_admin_user(hou_req);
    if (!hou_admin) {
      console.error("[hou-ai-car-comment] 非管理员调用，已拒绝");
      return hou_unauthorized("未登录或没有管理员权限，请登录管理员账号");
    }

    const hou_payload = await hou_req.json();
    const hou_car_id = Number(hou_payload.hou_car_id);
    if (!hou_car_id) {
      return hou_fail("缺少车型 id", 400);
    }

    const hou_api_key = Deno.env.get("SILICONFLOW_API_KEY") || "";
    if (!hou_api_key) {
      return hou_fail("服务端未配置 SILICONFLOW_API_KEY，请在 Supabase Edge Function Secrets 中配置后重试", 500);
    }

    const hou_cars = await hou_db("hou_car?hou_id=eq." + hou_car_id + "&select=*");
    if (!hou_cars || !hou_cars[0]) {
      return hou_fail("车型不存在", 404);
    }
    const hou_car = hou_cars[0];
    const hou_config_text = JSON.stringify(hou_car.hou_config || {});

    const hou_system =
      "你是汽车之家的资深车评编辑，需要基于车型参数撰写真实、克制的用户口碑评价。" +
      "必须包含三部分：优点、缺点、适合人群，用简体中文分点输出，总字数 160 至 260 字，不要使用 Markdown 标题符号。";

    const hou_user_prompt =
      `车型：${hou_car.hou_brand} ${hou_car.hou_series}\n` +
      `价格：${hou_car.hou_price} 万元\n` +
      `类别：${hou_car.hou_car_type}\n` +
      `排量：${hou_car.hou_displacement} L\n` +
      `配置参数：${hou_config_text}\n` +
      "请生成该车型的口碑评价。";

    const hou_llm_res = await fetch("https://api.siliconflow.cn/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + hou_api_key
      },
      body: JSON.stringify({
        model: HOU_MODEL,
        messages: [
          { role: "system", content: hou_system },
          { role: "user", content: hou_user_prompt }
        ],
        temperature: 0.7,
        max_tokens: 800
      })
    });

    const hou_llm_text = await hou_llm_res.text();
    if (!hou_llm_res.ok) {
      console.error("[hou-ai-car-comment] 大模型请求失败", hou_llm_res.status, hou_llm_text);
      return hou_fail("大模型服务暂时不可用，请稍后再试", 502);
    }

    const hou_llm_json = JSON.parse(hou_llm_text);
    const hou_comment =
      hou_llm_json && hou_llm_json.choices && hou_llm_json.choices[0] && hou_llm_json.choices[0].message
        ? String(hou_llm_json.choices[0].message.content || "").trim()
        : "";

    if (!hou_comment) {
      return hou_fail("大模型未返回有效口碑内容", 502);
    }

    const hou_updated = await hou_db("hou_car?hou_id=eq." + hou_car_id, "PATCH", {
      hou_ai_comment: hou_comment
    });

    console.log("[hou-ai-car-comment] 口碑生成完成", { hou_car_id, hou_admin: hou_admin.id });
    return hou_ok({
      hou_car_id: hou_car_id,
      hou_ai_comment: hou_comment,
      hou_updated: hou_updated && hou_updated[0] ? hou_updated[0].hou_id : hou_car_id
    });
  } catch (hou_error) {
    console.error("[hou-ai-car-comment] 处理异常", hou_error);
    return hou_fail("口碑生成服务异常，请稍后再试", 500);
  }
});
