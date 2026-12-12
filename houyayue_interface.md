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

## 6. 其他数据表访问（Supabase PostgREST）

| 场景 | 调用 |
| --- | --- |
| 车型列表 / 搜索 / 分页 | `hou_car` + `select('*', {count:'exact'})` + `ilike` / `eq` / `range` |
| 车型详情 | `hou_car` + `eq('hou_id', id)` + `single()` |
| 车型阅读量 +1 | `rpc('hou_car_view', { p_id: id })` |
| 资讯列表 / 详情 | `hou_article`，详情阅读量 `rpc('hou_article_view', { p_id: id })` |
| 登录 / 注册 / 退出 | `supabase.auth.signInWithPassword` / `signUp` / `signOut` |
| 个人资料 | `hou_profiles` + `eq('hou_id', auth.uid())` |
| 后台车型 / 资讯 CRUD | `insert` / `update` / `delete`（RLS 要求管理员） |
| 后台用户启用 / 禁用 | `hou_profiles.update({ hou_status })`（RLS 要求管理员） |

> 密钥安全：`SILICONFLOW_API_KEY` 只存放在 Supabase Edge Function Secrets，前端代码与浏览器网络请求中不出现大模型密钥。
