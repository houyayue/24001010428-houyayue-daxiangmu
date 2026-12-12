/*
姓名：侯雅月 | 学号：24001010428
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
功能：hou-ai-voice-ask —— 首页语音提问，音频转文字（ASR）后生成购车建议
*/

const HOU_CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

const HOU_CHAT_MODEL = "deepseek-ai/DeepSeek-V4-Flash";
const HOU_ASR_MODEL = "FunAudioLLM/SenseVoiceSmall";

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
    console.error("[hou-ai-voice-ask] 数据库请求失败", hou_path, hou_res.status, hou_text);
    throw new Error("数据库请求失败");
  }
  return hou_text ? JSON.parse(hou_text) : null;
}

async function hou_load_cars(): Promise<string> {
  try {
    const hou_cars = await hou_db(
      "hou_car?select=hou_brand,hou_series,hou_price,hou_car_type,hou_displacement,hou_config&order=hou_is_hot.desc&limit=10"
    );
    return (hou_cars || [])
      .map((hou_car: any) => {
        const hou_fuel = hou_car.hou_config && hou_car.hou_config.hou_fuel ? hou_car.hou_config.hou_fuel : "未知";
        return `${hou_car.hou_brand} ${hou_car.hou_series}｜${hou_car.hou_price}万｜${hou_car.hou_car_type}｜${hou_car.hou_displacement}L｜${hou_fuel}`;
      })
      .join("\n");
  } catch (hou_error) {
    console.error("[hou-ai-voice-ask] 读取车型库失败", hou_error);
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
    const hou_api_key = Deno.env.get("SILICONFLOW_API_KEY") || "";
    if (!hou_api_key) {
      return hou_fail("服务端未配置 SILICONFLOW_API_KEY，请在 Supabase Edge Function Secrets 中配置后重试", 500);
    }

    const hou_form = await hou_req.formData();
    const hou_file = hou_form.get("hou_audio");
    if (!hou_file || !(hou_file instanceof File) || hou_file.size === 0) {
      return hou_fail("未收到有效的录音文件", 400);
    }
    if (hou_file.size > 10 * 1024 * 1024) {
      return hou_fail("录音文件过大，请控制在 10MB 以内", 400);
    }

    const hou_asr_form = new FormData();
    hou_asr_form.append("file", hou_file, hou_file.name || "hou_voice.webm");
    hou_asr_form.append("model", HOU_ASR_MODEL);

    const hou_asr_res = await fetch("https://api.siliconflow.cn/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: "Bearer " + hou_api_key },
      body: hou_asr_form
    });
    const hou_asr_text = await hou_asr_res.text();
    if (!hou_asr_res.ok) {
      console.error("[hou-ai-voice-ask] 语音识别失败", hou_asr_res.status, hou_asr_text);
      return hou_fail("语音识别服务暂时不可用，请稍后再试", 502);
    }

    let hou_question = "";
    try {
      const hou_asr_json = JSON.parse(hou_asr_text);
      hou_question = String(hou_asr_json.text || "").trim();
    } catch (hou_parse_error) {
      console.error("[hou-ai-voice-ask] 语音识别返回解析失败", hou_asr_text);
      return hou_fail("语音识别结果解析失败", 502);
    }

    if (!hou_question) {
      return hou_fail("没有识别到有效的语音内容，请重新录制", 400);
    }

    const hou_car_context = await hou_load_cars();
    const hou_system =
      "你是汽车之家网站的智能购车顾问。用户通过语音提出了购车问题，请先理解问题，再结合站内车型数据给出简洁、可执行的购车建议。" +
      "用简体中文回答，分点说明，控制在 300 字以内，不要编造不存在的配置。\n站内热门车型参考：\n" +
      (hou_car_context || "暂无车型数据");

    const hou_chat_res = await fetch("https://api.siliconflow.cn/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + hou_api_key
      },
      body: JSON.stringify({
        model: HOU_CHAT_MODEL,
        messages: [
          { role: "system", content: hou_system },
          { role: "user", content: hou_question }
        ],
        temperature: 0.7,
        max_tokens: 900
      })
    });

    const hou_chat_text = await hou_chat_res.text();
    if (!hou_chat_res.ok) {
      console.error("[hou-ai-voice-ask] 购车建议生成失败", hou_chat_res.status, hou_chat_text);
      return hou_fail("购车建议生成失败，请稍后再试", 502);
    }

    const hou_chat_json = JSON.parse(hou_chat_text);
    const hou_reply =
      hou_chat_json && hou_chat_json.choices && hou_chat_json.choices[0] && hou_chat_json.choices[0].message
        ? String(hou_chat_json.choices[0].message.content || "").trim()
        : "";

    // 持久化语音会话，便于后台统计
    try {
      const hou_title = "语音提问：" + (hou_question.length > 16 ? hou_question.slice(0, 16) : hou_question);
      const hou_sessions = await hou_db("hou_chat_session", "POST", { hou_user_id: null, hou_title: hou_title });
      const hou_session_id = hou_sessions[0].hou_id;
      await hou_db("hou_chat_message", "POST", [
        { hou_session_id: hou_session_id, hou_role: "user", hou_content: hou_question },
        { hou_session_id: hou_session_id, hou_role: "assistant", hou_content: hou_reply }
      ]);
    } catch (hou_save_error) {
      console.error("[hou-ai-voice-ask] 会话写入失败（不影响返回）", hou_save_error);
    }

    console.log("[hou-ai-voice-ask] 语音提问完成", { hou_question });
    return hou_ok({ hou_text: hou_question, hou_reply: hou_reply, hou_model: HOU_CHAT_MODEL });
  } catch (hou_error) {
    console.error("[hou-ai-voice-ask] 处理异常", hou_error);
    return hou_fail("语音提问服务异常，请稍后再试", 500);
  }
});
