# 验收清单

> 说明：AI 相关运行时验证依赖 Supabase Edge Function Secret `SILICONFLOW_API_KEY`。当前 `开发信息.txt` 中为占位符 `YOUR_API_KEY`，因此「真实调用大模型返回内容」的三项暂未在浏览器中通过，代码与鉴权链路已验证；配置密钥后即可复测。

## 评分标准对齐（对照项目说明「自查重点」）

* [x] 所有静态资源（Swiper、ECharts、animate.css、iconfont、图片）均来自本地目录，全站无 CDN 链接
* [x] `car-detail.html`、`article-detail.html` 通过 `URLSearchParams` 解析 id 加载数据，无写死内容
* [x] `admin-index.html` 的 ECharts 图表数据来自统计 RPC 真实数据，非静态写死
* [x] 清除 `localStorage.hou_token` 后访问任一后台页，均自动跳转 `login.html`
* [x] 目录与文件名为英文，不使用中文文件名
* [x] 密码经 Supabase Auth 加密存储，登录、注册、退出流程可用
* [ ] 两项 LLM 功能具备真实业务能力：语音提问返回识别文本与购车建议；后台可生成并保存车型口碑（代码与鉴权已实现，待配置 `SILICONFLOW_API_KEY` 后做真实调用验证）
* [x] 根目录存在 `AGENTS.md` 且内容非空
* [x] 大模型 API Key 仅存于 Supabase Edge Function Secrets，前端代码与网络请求中不出现密钥
* [x] 车型相似度推荐由手写加权算法（0.5/0.3/0.2）计算，未调用大模型
* [x] 推荐接口返回计算后的前 4 条相似车型数据
* [ ] 首页录音按钮在 localhost 下可获取麦克风权限并完成录音上传（代码已实现，需人工授权麦克风后验证）

## 页面验收

* [x] 8 个前台页面齐备：`index.html`、`car-list.html`、`car-detail.html`、`article-list.html`、`article-detail.html`、`login.html`、`register.html`、`profile.html`
* [x] 4 个后台页面齐备：`admin-index.html`、`admin-car.html`、`admin-article.html`、`admin-user.html`
* [x] 每个页面均含 `header`、`main`、`footer` 与 viewport 声明
* [x] 页面 PC 定宽布局（1200px），无移动端响应式分支
* [x] `profile.html` 固定展示「后台管理」入口并可跳转 `admin-index.html`
* [x] `frontend/index.html` 页面导航区列出所有非 detail 页面链接

## JS 交互验收

* [x] 首页 Swiper 轮播自动播放，点击指示点可切换
* [x] 首页车型分类 Tab 点击切换内容
* [x] 登录、注册表单 submit 时执行正则校验并提示错误
* [x] localStorage 保存 token、浏览历史、搜索记录并在个人中心展示
* [x] 滚动时导航吸顶，返回顶部按钮随滚动显示/隐藏
* [x] 列表页输入关键词回车发起搜索请求

## 动画验收

* [x] 车型卡片 hover 有 0.3s ease 上浮与阴影过渡（transition）
* [x] 首页标签存在呼吸闪烁循环动画（animation）
* [x] 首页有 `requestAnimationFrame` 驱动的 Canvas 粒子背景

## AI 聊天验收

* [x] 8 个前台页面右下角均有悬浮聊天按钮，展开后界面一致
* [ ] 发送消息后收到 AI 回复，消息写入 `hou_chat_message`（待配置 `SILICONFLOW_API_KEY`）
* [ ] 未登录用户也可使用聊天（公开接口）（接口鉴权链路已验证，真实回复待配置密钥）
* [x] 聊天请求失败时控制台输出明确错误并提示用户

## 数据与安全验收

* [x] 5 张表结构符合 spec，字段均带 `hou_` 前缀
* [x] 每张业务表均有 20 条有意义的模拟数据
* [x] RLS 已启用，匿名用户只能读取车型与资讯，无法写入
* [x] 非管理员调用 `hou-ai-car-comment` 返回 `code:401`
* [x] `hou_database.md` 按执行顺序记录了建表、策略、函数与 INSERT 语句

## 工程规范验收

* [x] 所有 CSS 类名、JS 变量/函数名以 `hou_` 开头
* [x] 每个文件头部含「姓名：侯雅月 | 学号：24001010428 / 时间 / 大模型」注释块
* [x] 服务器返回的数据与错误均输出到浏览器控制台
* [x] `houyayue_prompt.md` 采用追加写入，覆盖不少于 10 条开发指令
* [x] `README.md` 包含项目简介、目录说明与运行步骤
* [x] `houyayue_interface.md` 包含 4 个 Edge Function 与统计 RPC 的请求/响应示例
