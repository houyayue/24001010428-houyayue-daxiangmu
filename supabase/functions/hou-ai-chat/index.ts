/*
姓名：侯雅月 | 学号：24001010428
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
功能：hou-ai-chat —— 全站悬浮 AI 聊天窗后端，代理硅基流动大模型并持久化会话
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
    console.error("[hou-ai-chat] 数据库请求失败", hou_path, hou_res.status, hou_text);
    throw new Error("数据库请求失败");
  }
  return hou_text ? JSON.parse(hou_text) : null;
}

async function hou_get_user_id(hou_req: Request): Promise<string | null> {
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
    return hou_user && hou_user.id ? hou_user.id : null;
  } catch (hou_error) {
    console.error("[hou-ai-chat] 解析登录用户失败", hou_error);
    return null;
  }
}

async function hou_load_cars(): Promise<string> {
  try {
    const hou_cars = await hou_db(
      "hou_car?select=hou_brand,hou_series,hou_price,hou_car_type,hou_displacement,hou_config&order=hou_is_hot.desc&limit=8"
    );
    return (hou_cars || [])
      .map((hou_car: any) => {
        const hou_fuel = hou_car.hou_config && hou_car.hou_config.hou_fuel ? hou_car.hou_config.hou_fuel : "未知";
        return `${hou_car.hou_brand} ${hou_car.hou_series}｜${hou_car.hou_price}万｜${hou_car.hou_car_type}｜${hou_car.hou_displacement}L｜${hou_fuel}`;
      })
      .join("\n");
  } catch (hou_error) {
    console.error("[hou-ai-chat] 读取车型库失败", hou_error);
    return "";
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
    const hou_payload = await hou_req.json();
    const hou_message = String(hou_payload.hou_message || "").trim();
    if (!hou_message) {
      return hou_fail("消息内容不能为空", 400);
    }

    const hou_api_key = Deno.env.get("SILICONFLOW_API_KEY") || "";
    if (!hou_api_key) {
      return hou_fail("服务端未配置 SILICONFLOW_API_KEY，请在 Supabase Edge Function Secrets 中配置后重试", 500);
    }

    const hou_user_id = await hou_get_user_id(hou_req);
    let hou_session_id = Number(hou_payload.hou_session_id) || 0;

    if (!hou_session_id) {
      const hou_title = hou_message.length > 20 ? hou_message.slice(0, 20) : hou_message;
      const hou_session_rows = await hou_db("hou_chat_session", "POST", {
        hou_user_id: hou_user_id,
        hou_title: hou_title
      });
      hou_session_id = Number(hou_session_rows[0].hou_id);
    }

    const hou_car_context = await hou_load_cars();
    const hou_system =
      "你是汽车之家网站的智能购车顾问。请用简体中文回答，条理清晰，控制在 260 字以内。" +
      "涉及具体车型时结合参考数据，不要编造不存在的配置。\n站内热门车型参考：\n" +
      (hou_car_context || "暂无车型数据");

    const hou_history = Array.isArray(hou_payload.hou_history) ? hou_payload.hou_history.slice(-10) : [];
    const hou_messages = [{ role: "system", content: hou_system }];
    hou_history.forEach((hou_item: any) => {
      if (hou_item && (hou_item.role === "user" || hou_item.role === "assistant") && hou_item.content) {
        hou_messages.push({ role: hou_item.role, content: String(hou_item.content).slice(0, 2000) });
      }
    });
    hou_messages.push({ role: "user", content: hou_message });

    const hou_llm_res = await fetch("https://api.siliconflow.cn/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + hou_api_key
      },
      body: JSON.stringify({
        model: HOU_MODEL,
        messages: hou_messages,
        temperature: 0.7,
        max_tokens: 900
      })
    });

    const hou_llm_text = await hou_llm_res.text();
    if (!hou_llm_res.ok) {
      console.error("[hou-ai-chat] 大模型请求失败", hou_llm_res.status, hou_llm_text);
      return hou_fail("大模型服务暂时不可用，请稍后再试", 502);
    }

    const hou_llm_json = JSON.parse(hou_llm_text);
    const hou_reply =
      hou_llm_json && hou_llm_json.choices && hou_llm_json.choices[0] && hou_llm_json.choices[0].message
        ? String(hou_llm_json.choices[0].message.content || "").trim()
        : "";

    if (!hou_reply) {
      return hou_fail("大模型返回内容为空", 502);
    }

    await hou_db("hou_chat_message", "POST", [
      { hou_session_id: hou_session_id, hou_role: "user", hou_content: hou_message },
      { hou_session_id: hou_session_id, hou_role: "assistant", hou_content: hou_reply }
    ]);

    console.log("[hou-ai-chat] 对话完成", { hou_session_id, hou_user_id });
    return hou_ok({
      hou_session_id: hou_session_id,
      hou_reply: hou_reply,
      hou_model: HOU_MODEL
    });
  } catch (hou_error) {
    console.error("[hou-ai-chat] 处理异常", hou_error);
    return hou_fail("AI 聊天服务异常，请稍后再试", 500);
  }
});
