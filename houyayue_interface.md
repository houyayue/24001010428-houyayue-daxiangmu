# 接口文档 · 汽车之家 PC 端模仿与制作

姓名：侯雅月 | 学号：24001010428
后端形态：Supabase（PostgreSQL + Auth + Edge Functions）
项目地址：https://ndplimhfdiqahtpjawwj.supabase.co
统一返回结构：

```json
{ "code": 0, "message": "ok", "data": {} }
```

未登录 / 无权限：

```json
{ "code": 401, "message": "未登录，请登录", "data": null }
```

请求头约定（前端 anon key 已内置在 `frontend/js/hou_common.js`）：

```
apikey: <SUPABASE_ANON_KEY>
Authorization: Bearer <SUPABASE_ANON_KEY 或用户 access_token>
Content-Type: application/json
```

---

## 1. AI 聊天 `hou-ai-chat`

* 地址：`POST /functions/v1/hou-ai-chat`
* 权限：公开，匿名可调用
* 说明：注入汽车领域 system prompt 与站内热门车型上下文，代理硅基流动 `chat/completions`（`deepseek-ai/DeepSeek-V4-Flash`），消息写入 `hou_chat_session` / `hou_chat_message`。

请求体：

```json
{
  "hou_message": "20万左右适合家用的SUV",
  "hou_session_id": 0,
  "hou_history": [
    { "role": "user", "content": "上一轮问题" },
    { "role": "assistant", "content": "上一轮回答" }
  ]
}
```

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| hou_message | string | 是 | 用户本轮消息，最长 300 字 |
| hou_session_id | number | 否 | 已有会话 id，为 0 或不传则新建会话 |
| hou_history | array | 否 | 最近对话，最多使用最后 10 条 |

响应示例：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "hou_session_id": 21,
    "hou_reply": "20 万级家用 SUV 可以优先看比亚迪宋PLUS DM-i、本田CR-V……",
    "hou_model": "deepseek-ai/DeepSeek-V4-Flash"
  }
}
```

失败示例（未配置密钥）：

```json
{ "code": 500, "message": "服务端未配置 SILICONFLOW_API_KEY，请在 Supabase Edge Function Secrets 中配置后重试", "data": null }
```

---

## 2. 语音提问 `hou-ai-voice-ask`

* 地址：`POST /functions/v1/hou-ai-voice-ask`
* 权限：公开，匿名可调用
* 说明：接收浏览器 `MediaRecorder` 录音，转发硅基流动 `audio/transcriptions`（`FunAudioLLM/SenseVoiceSmall`）得到问题文本，再检索 `hou_car` 组装提示词生成购车建议。

请求：`multipart/form-data`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| hou_audio | File | 是 | 录音文件（webm/wav 等），不超过 10MB |

响应示例：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "hou_text": "我想买一辆二十万左右的家用SUV",
    "hou_reply": "建议优先考虑空间与用车成本：1. 比亚迪宋PLUS DM-i……",
    "hou_model": "deepseek-ai/DeepSeek-V4-Flash"
  }
}
```

失败示例：

```json
{ "code": 400, "message": "未收到有效的录音文件", "data": null }
```

---

## 3. AI 生成车型口碑 `hou-ai-car-comment`

* 地址：`POST /functions/v1/hou-ai-car-comment`
* 权限：**仅管理员**（`Authorization: Bearer <管理员 access_token>`）
* 说明：读取车型参数，生成包含优点 / 缺点 / 适合人群的口碑，回填 `hou_car.hou_ai_comment`。

请求体：

```json
{ "hou_car_id": 1 }
```

响应示例：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "hou_car_id": 1,
    "hou_ai_comment": "优点：刀片电池安全性高……\n缺点：车机偶有卡顿……\n适合人群：注重安全与用车成本的家庭用户。",
    "hou_updated": 1
  }
}
```

无权限响应：

```json
{ "code": 401, "message": "未登录或没有管理员权限，请登录管理员账号", "data": null }
```

---

## 4. 相似车型推荐 `hou-car-recommend`

* 地址：`GET /functions/v1/hou-car-recommend?id=3` 或 `POST /functions/v1/hou-car-recommend`（body：`{"hou_car_id":3}`）
* 权限：公开，匿名可调用
* 说明：自研加权相似度算法，不调用大模型。
  * 价格相似度权重 0.5：`1 - |价差| / 当前车价`，结果限制在 0~1
  * 车型类别权重 0.3：同为 SUV / 轿车 / MPV 得 1 分
  * 排量相似度权重 0.2：`1 - |排量差| / 当前排量`，纯电同为 0 视为完全一致
  * `score = 0.5 × 价格分 + 0.3 × 类别分 + 0.2 × 排量分`，排除自身后按 score 降序取前 4

响应示例（节选）：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "hou_base_car": {
      "hou_id": 1,
      "hou_brand": "比亚迪",
      "hou_series": "汉EV",
      "hou_price": 21.98,
      "hou_car_type": "轿车",
      "hou_displacement": 0
    },
    "hou_list": [
      { "hou_id": 5, "hou_brand": "丰田", "hou_series": "凯美瑞", "hou_price": 17.98, "hou_score": 0.709 },
      { "hou_id": 11, "hou_brand": "小鹏", "hou_series": "G6", "hou_price": 20.99, "hou_score": 0.6775 },
      { "hou_id": 13, "hou_brand": "宝马", "hou_series": "3系", "hou_price": 29.99, "hou_score": 0.6178 },
      { "hou_id": 3, "hou_brand": "特斯拉", "hou_series": "Model Y", "hou_price": 26.39, "hou_score": 0.5997 }
    ]
  }
}
```

---

## 5. 仪表盘统计 RPC `hou_stat_overview`

* 调用方式：`supabase.rpc('hou_stat_overview')`
* 权限：公开只读（`grant execute to anon, authenticated`）
* 说明：所有数据来自数据库实时统计，不是前端写死。

响应示例：

```json
{
  "total_car": 20,
  "total_article": 20,
  "total_user": 21,
  "total_chat": 20,
  "car_type": [
    { "name": "SUV", "value": 12 },
    { "name": "轿车", "value": 6 },
    { "name": "MPV", "value": 2 }
  ],
  "article_category": [
    { "name": "用车", "value": 5 },
    { "name": "导购", "value": 4 }
  ],
  "last7": [
    { "label": "12-01", "car": 1, "article": 1 }
  ],
  "hot_car": [
    { "brand": "特斯拉", "series": "Model Y", "price": 26.39, "views": 15680 }
  ]
}
```

---

## 6. 车型列表（分页）

* 地址：`GET /rest/v1/hou_car`
* 权限：公开只读（匿名 anon key 即可）
* 说明：车型列表页按创建时间倒序分页，每页 12 条；总数通过 `Prefer: count=exact` 取响应头 `Content-Range`。

完整请求：

```
GET /rest/v1/hou_car?select=*&order=hou_create_time.desc&offset=0&limit=12
apikey: <SUPABASE_ANON_KEY>
Authorization: Bearer <SUPABASE_ANON_KEY>
Prefer: count=exact
```

| 参数 | 位置 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| select | query | string | 是 | 返回字段，`*` 表示全部 |
| order | query | string | 否 | 排序，如 `hou_create_time.desc` |
| offset | query | number | 否 | 偏移量，`(页码-1) × 每页条数` |
| limit | query | number | 否 | 每页条数，默认 12 |
| hou_car_type | query | string | 否 | 类别过滤，如 `eq.SUV` |

响应示例（HTTP 200，节选一条）：

```json
[
  {
    "hou_id": 1,
    "hou_brand": "比亚迪",
    "hou_series": "汉EV",
    "hou_price": 21.98,
    "hou_cover": "hou_car_01.jpg",
    "hou_config": { "hou_seats": 5, "hou_fuel": "纯电", "hou_range": "715km" },
    "hou_is_hot": true,
    "hou_car_type": "轿车",
    "hou_displacement": 0,
    "hou_ai_comment": "优点：刀片电池安全性高……",
    "hou_view_count": 15680,
    "hou_create_time": "2026-11-07T08:13:52.077195+00:00"
  }
]
```

响应头 `Content-Range: 0-11/20`（20 为总条数，前端据此渲染分页）。

---

## 7. 车型搜索（关键词）

* 地址：`GET /rest/v1/hou_car`
* 权限：公开只读
* 说明：按品牌或车系模糊匹配，可与类别条件叠加；关键词在 `frontend/js/hou_car_list.js` 中先过滤掉 `( ) , " \ %` 等会破坏 PostgREST 语法的字符。

完整请求：

```
GET /rest/v1/hou_car?select=hou_id,hou_brand,hou_series,hou_price,hou_car_type,hou_cover&or=(hou_brand.ilike.*比亚迪*,hou_series.ilike.*比亚迪*)&hou_car_type=eq.SUV&offset=0&limit=12
apikey: <SUPABASE_ANON_KEY>
Authorization: Bearer <SUPABASE_ANON_KEY>
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| or | string | 否 | 多字段模糊匹配，`(字段.ilike.*关键词*,字段2.ilike.*关键词*)` |
| hou_car_type | string | 否 | 类别过滤，`eq.SUV` / `eq.轿车` / `eq.MPV` |
| order | string | 否 | 排序字段 |

响应示例（HTTP 200）：

```json
[
  { "hou_id": 8, "hou_brand": "比亚迪", "hou_series": "宋PLUS DM-i", "hou_price": 15.98, "hou_car_type": "SUV", "hou_cover": "hou_car_08.jpg" }
]
```

无匹配时返回空数组 `[]`，前端显示「暂无符合条件的车型」。

---

## 8. 车型详情

* 地址：`GET /rest/v1/hou_car?hou_id=eq.{id}`
* 权限：公开只读
* 说明：详情页从 URL 的 `?id=` 取主键，查询单条记录，再并发请求相似车型推荐与阅读量自增。

完整请求：

```
GET /rest/v1/hou_car?select=*&hou_id=eq.1
apikey: <SUPABASE_ANON_KEY>
Authorization: Bearer <SUPABASE_ANON_KEY>
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| select | string | 是 | 固定 `*` |
| hou_id | string | 是 | 主键过滤，`eq.主键值` |

响应示例（HTTP 200，取数组第 0 条）：

```json
[
  {
    "hou_id": 1,
    "hou_brand": "比亚迪",
    "hou_series": "汉EV",
    "hou_price": 21.98,
    "hou_cover": "hou_car_01.jpg",
    "hou_config": { "hou_seats": 5, "hou_fuel": "纯电", "hou_power": "180kW", "hou_range": "715km", "hou_gearbox": "单速", "hou_highlight": "刀片电池" },
    "hou_is_hot": true,
    "hou_car_type": "轿车",
    "hou_displacement": 0,
    "hou_ai_comment": "优点：刀片电池安全性高……",
    "hou_view_count": 15681,
    "hou_create_time": "2026-11-07T08:13:52.077195+00:00"
  }
]
```

阅读量自增（RPC）：

```
POST /rest/v1/rpc/hou_car_view
Content-Type: application/json

{ "p_id": 1 }
```

响应：HTTP 200，返回自增后的阅读量整数，如 `15681`。主键不存在时返回 `[]`，前端提示「车型不存在」并给出返回列表入口。

---

## 9. 资讯列表与资讯详情

列表请求：

```
GET /rest/v1/hou_article?select=hou_id,hou_title,hou_cover,hou_category,hou_view_count,hou_create_time&order=hou_create_time.desc&offset=0&limit=12
apikey: <SUPABASE_ANON_KEY>
Authorization: Bearer <SUPABASE_ANON_KEY>
Prefer: count=exact
```

详情请求：

```
GET /rest/v1/hou_article?select=*&hou_id=eq.5
apikey: <SUPABASE_ANON_KEY>
Authorization: Bearer <SUPABASE_ANON_KEY>
```

阅读量自增：`POST /rest/v1/rpc/hou_article_view`，body `{ "p_id": 5 }`。

列表响应示例：

```json
[
  {
    "hou_id": 5,
    "hou_title": "20 万级新能源轿车怎么选？",
    "hou_cover": "hou_article_05.jpg",
    "hou_category": "导购",
    "hou_view_count": 8420,
    "hou_create_time": "2026-11-09T10:22:13.441+00:00"
  }
]
```

详情响应示例（节选）：

```json
[
  {
    "hou_id": 5,
    "hou_title": "20 万级新能源轿车怎么选？",
    "hou_cover": "hou_article_05.jpg",
    "hou_content": "随着电池成本下降……（正文）",
    "hou_category": "导购",
    "hou_view_count": 8421,
    "hou_create_time": "2026-11-09T10:22:13.441+00:00"
  }
]
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| select | string | 是 | 字段列表或 `*` |
| hou_id | string | 条件 | 详情必传，`eq.主键值` |
| order | string | 否 | 列表排序 |
| offset / limit | number | 否 | 列表分页 |

---

## 10. 后台用户管理（管理员）

* 权限：`Authorization: Bearer <管理员 access_token>`，RLS 要求 `hou_is_admin()` 为真
* 说明：后台用户管理页的增、改、删，分别对应 PostgREST 的 insert / update / delete。

新增：

```
POST /rest/v1/hou_profiles
Content-Type: application/json
Prefer: return=representation

{ "hou_id": "5f1c1e7a-3f0e-4b3b-9b6c-6a2d1f0c9a11", "hou_nickname": "车主小王", "hou_phone": "13800000002", "hou_role": "user", "hou_status": "active" }
```

编辑：

```
PATCH /rest/v1/hou_profiles?hou_id=eq.5f1c1e7a-3f0e-4b3b-9b6c-6a2d1f0c9a11
Content-Type: application/json

{ "hou_nickname": "车主小王", "hou_phone": "13800000002", "hou_role": "user", "hou_status": "disabled" }
```

删除：

```
DELETE /rest/v1/hou_profiles?hou_id=eq.5f1c1e7a-3f0e-4b3b-9b6c-6a2d1f0c9a11
```

响应示例（新增 HTTP 201 / 编辑 HTTP 200）：

```json
[
  {
    "hou_id": "5f1c1e7a-3f0e-4b3b-9b6c-6a2d1f0c9a11",
    "hou_nickname": "车主小王",
    "hou_phone": "13800000002",
    "hou_role": "user",
    "hou_status": "active",
    "hou_created_at": "2026-12-13T05:20:11.312+00:00"
  }
]
```

无权限响应（HTTP 403，RLS 拒绝）：

```json
{ "code": "42501", "message": "new row violates row-level security policy for table \"hou_profiles\"", "details": null, "hint": null }
```

后台车型、资讯的增删改与之同构，仅把表名换成 `hou_car` / `hou_article`，主键换成 `hou_id=eq.数字主键`。

---

## 11. 响应结构与前端统一封装

PostgREST 原生返回数组/对象，用 HTTP 状态码表示结果；前端在 `frontend/js/hou_common.js` 的 `hou_select` / `hou_write` 中统一转换成 `{ code, message, data }`，页面只处理这一种结构：

| 原生响应 | 判定条件 | 前端统一结构 |
| --- | --- | --- |
| HTTP 200/201 + JSON | `error` 为空 | `{ "code": 0, "message": "ok", "data": <原生数据> }` |
| HTTP 4xx/5xx + JSON | `error` 存在 | `{ "code": <HTTP 状态码>, "message": <error.message>, "data": null }` |
| RLS 拒绝 | `error.code = 42501` | `{ "code": 403, "message": "无权限：需要管理员账号", "data": null }` |
| 未登录或 token 失效 | `error.code = PGRST301` | `{ "code": 401, "message": "登录已过期，请重新登录", "data": null }` |

所有响应与错误同时通过 `console.log` / `console.error` 输出到浏览器控制台。

---

## 12. 接口清单汇总

| 序号 | 接口 | 方法 | 路径 | 权限 | 对应评分项 |
| --- | --- | --- | --- | --- | --- |
| 1 | AI 聊天 | POST | `/functions/v1/hou-ai-chat` | 公开 | LLM 调用 |
| 2 | 语音提问 | POST | `/functions/v1/hou-ai-voice-ask` | 公开 | LLM 调用 |
| 3 | AI 生成口碑 | POST | `/functions/v1/hou-ai-car-comment` | 管理员 | LLM 调用 |
| 4 | 相似车型推荐 | GET / POST | `/functions/v1/hou-car-recommend` | 公开 | 数据接口 |
| 5 | 仪表盘统计 | POST | `/rest/v1/rpc/hou_stat_overview` | 公开 | 数据接口 |
| 6 | 车型列表 | GET | `/rest/v1/hou_car` | 公开 | 列表 |
| 7 | 车型搜索 | GET | `/rest/v1/hou_car?or=...` | 公开 | 搜索 |
| 8 | 车型详情 | GET | `/rest/v1/hou_car?hou_id=eq.{id}` | 公开 | 详情 |
| 9 | 资讯列表 | GET | `/rest/v1/hou_article` | 公开 | 列表 |
| 10 | 资讯详情 | GET | `/rest/v1/hou_article?hou_id=eq.{id}` | 公开 | 详情 |
| 11 | 用户管理（增/改/删） | POST / PATCH / DELETE | `/rest/v1/hou_profiles` | 管理员 | 后台 CRUD |

> 密钥安全：`SILICONFLOW_API_KEY` 只存放在 Supabase Edge Function Secrets，前端代码与浏览器网络请求中不出现大模型密钥。
