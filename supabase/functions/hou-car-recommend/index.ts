/*
姓名：侯雅月 | 学号：24001010428
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
功能：hou-car-recommend —— 自研加权相似度算法（价格 0.5 / 类别 0.3 / 排量 0.2），取前 4
*/

const HOU_CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
};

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

async function hou_db(hou_path: string): Promise<any> {
  const hou_url = Deno.env.get("SUPABASE_URL") || "";
  const hou_service_key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const hou_res = await fetch(hou_url + "/rest/v1/" + hou_path, {
    headers: {
      apikey: hou_service_key,
      Authorization: "Bearer " + hou_service_key
    }
  });
  const hou_text = await hou_res.text();
  if (!hou_res.ok) {
    console.error("[hou-car-recommend] 数据库请求失败", hou_path, hou_res.status, hou_text);
    throw new Error("数据库请求失败");
  }
  return hou_text ? JSON.parse(hou_text) : null;
}

function hou_clamp(hou_value: number): number {
  return Math.max(0, Math.min(1, hou_value));
}

function hou_similarity(hou_base: any, hou_target: any): number {
  const hou_base_price = Number(hou_base.hou_price) || 0;
  const hou_target_price = Number(hou_target.hou_price) || 0;

  // 价格相似度（权重 0.5）：价差越小得分越高
  const hou_price_score =
    hou_base_price > 0 ? hou_clamp(1 - Math.abs(hou_target_price - hou_base_price) / hou_base_price) : 0;

  // 类别相似度（权重 0.3）：同为 SUV / 轿车 / MPV 得满分
  const hou_type_score = hou_base.hou_car_type === hou_target.hou_car_type ? 1 : 0;

  // 排量相似度（权重 0.2）：排量越接近得分越高，纯电同为 0 视为完全一致
  const hou_base_disp = Number(hou_base.hou_displacement) || 0;
  const hou_target_disp = Number(hou_target.hou_displacement) || 0;
  let hou_disp_score = 0;
  if (hou_base_disp === 0 && hou_target_disp === 0) {
    hou_disp_score = 1;
  } else if (hou_base_disp > 0) {
    hou_disp_score = hou_clamp(1 - Math.abs(hou_target_disp - hou_base_disp) / hou_base_disp);
  }

  const hou_score = 0.5 * hou_price_score + 0.3 * hou_type_score + 0.2 * hou_disp_score;
  return Math.round(hou_score * 10000) / 10000;
}

Deno.serve(async (hou_req) => {
  if (hou_req.method === "OPTIONS") {
    return new Response("ok", { headers: HOU_CORS });
  }

  try {
    let hou_car_id = 0;
    if (hou_req.method === "GET") {
      const hou_url_obj = new URL(hou_req.url);
      hou_car_id = Number(hou_url_obj.searchParams.get("id")) || 0;
    } else if (hou_req.method === "POST") {
      const hou_payload = await hou_req.json().catch(() => ({}));
      hou_car_id = Number(hou_payload.hou_car_id) || 0;
    } else {
      return hou_fail("仅支持 GET 或 POST 请求", 405);
    }

    if (!hou_car_id) {
      return hou_fail("缺少车型 id", 400);
    }

    const hou_cars = await hou_db("hou_car?select=*&order=hou_id.asc");
    if (!hou_cars || !hou_cars.length) {
      return hou_fail("车型库为空", 404);
    }

    const hou_base = hou_cars.find((hou_item: any) => Number(hou_item.hou_id) === hou_car_id);
    if (!hou_base) {
      return hou_fail("车型不存在", 404);
    }

    const hou_list = hou_cars
      .filter((hou_item: any) => Number(hou_item.hou_id) !== hou_car_id)
      .map((hou_item: any) => ({
        ...hou_item,
        hou_score: hou_similarity(hou_base, hou_item)
      }))
      .sort((hou_a: any, hou_b: any) => hou_b.hou_score - hou_a.hou_score)
      .slice(0, 4);

    console.log("[hou-car-recommend] 推荐完成", {
      hou_car_id: hou_car_id,
      hou_list: hou_list.map((hou_item: any) => ({ id: hou_item.hou_id, score: hou_item.hou_score }))
    });

    return hou_ok({
      hou_base_car: {
        hou_id: hou_base.hou_id,
        hou_brand: hou_base.hou_brand,
        hou_series: hou_base.hou_series,
        hou_price: hou_base.hou_price,
        hou_car_type: hou_base.hou_car_type,
        hou_displacement: hou_base.hou_displacement
      },
      hou_list: hou_list
    });
  } catch (hou_error) {
    console.error("[hou-car-recommend] 处理异常", hou_error);
    return hou_fail("推荐服务异常，请稍后再试", 500);
  }
});
