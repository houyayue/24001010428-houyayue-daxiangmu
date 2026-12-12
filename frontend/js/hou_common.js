/*
姓名：侯雅月 | 学号：24001010428
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
文件说明：全站公共脚本（Supabase 客户端、统一请求封装、登录态、本地存储、页头页脚交互）
*/

(function () {
  "use strict";

  var HOU_SUPABASE_URL = "https://ndplimhfdiqahtpjawwj.supabase.co";
  var HOU_SUPABASE_ANON_KEY =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5kcGxpbWhmZGlxYWh0cGphd3dqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0MDc2MDQsImV4cCI6MjExMDk4MzYwNH0.9QLgXou5Sc6nasatAnoQmDkVjzHTSGgsIJRxlePGMwM";

  var hou_client = null;

  function hou_log(hou_tag, hou_data) {
    console.log("[hou]" + (hou_tag ? " " + hou_tag : ""), hou_data);
  }

  function hou_log_error(hou_tag, hou_data) {
    console.error("[hou]" + (hou_tag ? " " + hou_tag : ""), hou_data);
  }

  function hou_get_client() {
    if (hou_client) {
      return hou_client;
    }
    if (typeof window.supabase === "undefined" || !window.supabase.createClient) {
      hou_log_error("supabase.js 未加载成功", window.supabase);
      return null;
    }
    hou_client = window.supabase.createClient(HOU_SUPABASE_URL, HOU_SUPABASE_ANON_KEY);
    return hou_client;
  }

  function hou_get_token() {
    return localStorage.getItem("hou_token") || "";
  }

  function hou_set_token(hou_token) {
    localStorage.setItem("hou_token", hou_token || "");
  }

  function hou_clear_token() {
    localStorage.removeItem("hou_token");
    localStorage.removeItem("hou_profile");
    localStorage.removeItem("hou_user");
  }

  function hou_get_user() {
    try {
      return JSON.parse(localStorage.getItem("hou_user") || "null");
    } catch (hou_err) {
      return null;
    }
  }

  function hou_set_user(hou_user) {
    localStorage.setItem("hou_user", JSON.stringify(hou_user || null));
    if (hou_user && hou_user.hou_role) {
      localStorage.setItem("hou_role", hou_user.hou_role);
    }
  }

  function hou_is_admin() {
    var hou_user = hou_get_user();
    return !!hou_user && hou_user.hou_role === "admin";
  }

  function hou_redirect_login() {
    window.location.href = "login.html?redirect=" + encodeURIComponent(window.location.pathname.split("/").pop() + window.location.search);
  }

  function hou_require_login() {
    if (!hou_get_token()) {
      hou_log_error("未登录，跳转登录页", null);
      hou_redirect_login();
      return false;
    }
    return true;
  }

  // 统一调用 Supabase Edge Function，返回 {code, message, data}
  function hou_call_function(hou_name, hou_body, hou_options) {
    var hou_opt = hou_options || {};
    var hou_token = hou_get_token() || HOU_SUPABASE_ANON_KEY;
    var hou_headers = {
      "Content-Type": "application/json",
      apikey: HOU_SUPABASE_ANON_KEY,
      Authorization: "Bearer " + hou_token
    };
    hou_log("请求 Edge Function: " + hou_name, hou_body);
    return fetch(HOU_SUPABASE_URL + "/functions/v1/" + hou_name, {
      method: "POST",
      headers: hou_headers,
      body: JSON.stringify(hou_body || {})
    })
      .then(function (hou_res) {
        return hou_res.text().then(function (hou_text) {
          var hou_json = null;
          try {
            hou_json = hou_text ? JSON.parse(hou_text) : null;
          } catch (hou_parse_error) {
            hou_log_error("Edge Function 返回非 JSON: " + hou_name, hou_text);
            throw new Error("接口返回格式异常");
          }
          hou_log("Edge Function 响应: " + hou_name, hou_json);
          if (!hou_res.ok && (!hou_json || typeof hou_json.code === "undefined")) {
            throw new Error("接口请求失败（HTTP " + hou_res.status + "）");
          }
          if (hou_json && hou_json.code === 401 && !hou_opt.hou_silent_401) {
            hou_log_error("接口鉴权失败：" + hou_name, hou_json);
          }
          return hou_json;
        });
      })
      .catch(function (hou_error) {
        hou_log_error("Edge Function 调用失败: " + hou_name, hou_error);
        throw hou_error;
      });
  }

  // 统一查询 Supabase 数据表
  function hou_select(hou_table, hou_builder) {
    var hou_db = hou_get_client();
    if (!hou_db) {
      return Promise.reject(new Error("Supabase 客户端初始化失败"));
    }
    var hou_query = hou_db.from(hou_table).select("*");
    if (typeof hou_builder === "function") {
      hou_query = hou_builder(hou_query);
    }
    return hou_query.then(function (hou_result) {
      if (hou_result.error) {
        hou_log_error("查询 " + hou_table + " 失败", hou_result.error);
        throw hou_result.error;
      }
      hou_log("查询 " + hou_table + " 成功", hou_result.data);
      return hou_result.data;
    });
  }

  function hou_write(hou_table, hou_action, hou_payload, hou_filter) {
    var hou_db = hou_get_client();
    if (!hou_db) {
      return Promise.reject(new Error("Supabase 客户端初始化失败"));
    }
    var hou_query = hou_db.from(hou_table)[hou_action](hou_payload);
    if (typeof hou_filter === "function") {
      hou_query = hou_filter(hou_query);
    }
    return hou_query.then(function (hou_result) {
      if (hou_result.error) {
        hou_log_error("写入 " + hou_table + " 失败", hou_result.error);
        throw hou_result.error;
      }
      hou_log("写入 " + hou_table + " 成功", hou_result.data);
      return hou_result.data;
    });
  }

  function hou_escape_html(hou_value) {
    return String(hou_value === null || typeof hou_value === "undefined" ? "" : hou_value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function hou_format_price(hou_price) {
    var hou_num = Number(hou_price);
    if (isNaN(hou_num)) {
      return "--";
    }
    return hou_num.toFixed(2).replace(/\.00$/, "") + " 万";
  }

  function hou_asset(hou_path) {
    if (!hou_path) {
      return "images/hou_car_01.svg";
    }
    if (/^(https?:)?\/\//.test(hou_path) || hou_path.indexOf("images/") === 0 || hou_path.indexOf("/") === 0) {
      return hou_path;
    }
    return "images/" + hou_path;
  }

  var hou_toast_timer = 0;

  function hou_toast(hou_message, hou_is_error) {
    var hou_el = document.getElementById("hou_toast");
    if (!hou_el) {
      hou_el = document.createElement("div");
      hou_el.id = "hou_toast";
      hou_el.className = "hou_toast";
      document.body.appendChild(hou_el);
    }
    hou_el.className = "hou_toast" + (hou_is_error ? " hou_toast_error" : "");
    hou_el.textContent = hou_message;
    void hou_el.offsetWidth;
    hou_el.classList.add("hou_show");
    clearTimeout(hou_toast_timer);
    hou_toast_timer = setTimeout(function () {
      hou_el.classList.remove("hou_show");
    }, 2600);
  }

  // ---------- localStorage：浏览历史 / 搜索记录 ----------
  function hou_read_list(hou_key) {
    try {
      var hou_list = JSON.parse(localStorage.getItem(hou_key) || "[]");
      return Array.isArray(hou_list) ? hou_list : [];
    } catch (hou_err) {
      return [];
    }
  }

  function hou_add_history(hou_car) {
    if (!hou_car) {
      return;
    }
    var hou_list = hou_read_list("hou_history").filter(function (hou_item) {
      return String(hou_item.hou_id) !== String(hou_car.hou_id);
    });
    hou_list.unshift({
      hou_id: hou_car.hou_id,
      hou_brand: hou_car.hou_brand,
      hou_series: hou_car.hou_series,
      hou_price: hou_car.hou_price,
      hou_cover: hou_car.hou_cover,
      hou_time: Date.now()
    });
    localStorage.setItem("hou_history", JSON.stringify(hou_list.slice(0, 20)));
  }

  function hou_get_history() {
    return hou_read_list("hou_history");
  }

  function hou_add_search(hou_keyword) {
    var hou_kw = String(hou_keyword || "").trim();
    if (!hou_kw) {
      return;
    }
    var hou_list = hou_read_list("hou_search_history").filter(function (hou_item) {
      return hou_item !== hou_kw;
    });
    hou_list.unshift(hou_kw);
    localStorage.setItem("hou_search_history", JSON.stringify(hou_list.slice(0, 10)));
  }

  function hou_get_searches() {
    return hou_read_list("hou_search_history");
  }

  // ---------- 页头 / 页脚 ----------
  function hou_render_header_user() {
    var hou_box = document.getElementById("hou_header_user");
    if (!hou_box) {
      return;
    }
    var hou_user = hou_get_user();
    if (hou_get_token() && hou_user) {
      hou_box.innerHTML =
        '<span class="hou_text_sub">你好，' +
        hou_escape_html(hou_user.hou_nickname || hou_user.hou_email || "车主") +
        "</span>" +
        '<a href="profile.html">我的</a>' +
        '<a href="javascript:;" id="hou_header_logout">退出</a>';
      var hou_logout = document.getElementById("hou_header_logout");
      if (hou_logout) {
        hou_logout.addEventListener("click", function () {
          var hou_db = hou_get_client();
          var hou_done = function () {
            hou_clear_token();
            hou_log("已退出登录", null);
            hou_toast("已退出登录");
            setTimeout(function () {
              window.location.reload();
            }, 400);
          };
          if (hou_db) {
            hou_db.auth.signOut().then(hou_done, hou_done);
          } else {
            hou_done();
          }
        });
      }
    } else {
      hou_box.innerHTML = '<a href="login.html">登录</a><a href="register.html">注册</a>';
    }
  }

  function hou_mark_active_nav() {
    var hou_file = window.location.pathname.split("/").pop() || "index.html";
    var hou_links = document.querySelectorAll(".hou_header_nav a");
    Array.prototype.forEach.call(hou_links, function (hou_link) {
      var hou_href = (hou_link.getAttribute("href") || "").split("?")[0];
      if (hou_href === hou_file) {
        hou_link.classList.add("hou_active");
      }
    });
  }

  function hou_bind_global_search() {
    var hou_forms = document.querySelectorAll(".hou_header_search");
    Array.prototype.forEach.call(hou_forms, function (hou_form) {
      var hou_input = hou_form.querySelector("input");
      var hou_button = hou_form.querySelector("button");
      if (!hou_input) {
        return;
      }
      var hou_submit = function () {
        var hou_kw = hou_input.value.trim();
        if (!hou_kw) {
          hou_toast("请输入搜索关键词", true);
          return;
        }
        hou_add_search(hou_kw);
        window.location.href = "car-list.html?kw=" + encodeURIComponent(hou_kw);
      };
      hou_input.addEventListener("keydown", function (hou_event) {
        if (hou_event.key === "Enter") {
          hou_event.preventDefault();
          hou_submit();
        }
      });
      if (hou_button) {
        hou_button.addEventListener("click", hou_submit);
      }
    });
  }

  function hou_init_backtop() {
    if (document.getElementById("hou_backtop")) {
      return;
    }
    var hou_btn = document.createElement("button");
    hou_btn.id = "hou_backtop";
    hou_btn.className = "hou_backtop";
    hou_btn.type = "button";
    hou_btn.title = "返回顶部";
    hou_btn.innerHTML = "↑";
    document.body.appendChild(hou_btn);
    hou_btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    var hou_toggle = function () {
      if (window.pageYOffset > 320) {
        hou_btn.classList.add("hou_show");
      } else {
        hou_btn.classList.remove("hou_show");
      }
    };
    window.addEventListener("scroll", hou_toggle, { passive: true });
    hou_toggle();
  }

  // 表单校验辅助
  function hou_check_pattern(hou_value, hou_reg, hou_text) {
    if (!hou_reg.test(String(hou_value || "").trim())) {
      hou_toast(hou_text, true);
      return false;
    }
    return true;
  }

  function hou_sync_session() {
    var hou_db = hou_get_client();
    if (!hou_db) {
      return;
    }
    hou_db.auth
      .getSession()
      .then(function (hou_res) {
        var hou_session = hou_res && hou_res.data ? hou_res.data.session : null;
        if (hou_session && hou_session.access_token) {
          var hou_meta = hou_session.user.user_metadata || {};
          var hou_app = hou_session.user.app_metadata || {};
          var hou_existing = hou_get_user() || {};
          hou_set_token(hou_session.access_token);
          hou_set_user({
            hou_id: hou_session.user.id,
            hou_email: hou_session.user.email,
            hou_nickname:
              hou_meta.hou_nickname || hou_existing.hou_nickname || (hou_session.user.email || "车主").split("@")[0],
            hou_role: hou_app.hou_role || hou_existing.hou_role || "user"
          });
          hou_render_header_user();
          hou_log("登录态已同步", { hou_email: hou_session.user.email });
        }
      })
      .catch(function (hou_error) {
        hou_log_error("同步登录态失败", hou_error);
      });
  }

  function hou_init_common() {
    hou_get_client();
    hou_mark_active_nav();
    hou_render_header_user();
    hou_bind_global_search();
    hou_init_backtop();
    hou_sync_session();
    hou_log("公共脚本初始化完成", { hou_url: HOU_SUPABASE_URL });
  }

  window.hou_log = hou_log;
  window.hou_log_error = hou_log_error;
  window.hou_get_client = hou_get_client;
  window.hou_supabase_url = HOU_SUPABASE_URL;
  window.hou_supabase_key = HOU_SUPABASE_ANON_KEY;
  window.hou_get_token = hou_get_token;
  window.hou_set_token = hou_set_token;
  window.hou_clear_token = hou_clear_token;
  window.hou_get_user = hou_get_user;
  window.hou_set_user = hou_set_user;
  window.hou_is_admin = hou_is_admin;
  window.hou_require_login = hou_require_login;
  window.hou_redirect_login = hou_redirect_login;
  window.hou_call_function = hou_call_function;
  window.hou_select = hou_select;
  window.hou_write = hou_write;
  window.hou_escape_html = hou_escape_html;
  window.hou_format_price = hou_format_price;
  window.hou_asset = hou_asset;
  window.hou_toast = hou_toast;
  window.hou_add_history = hou_add_history;
  window.hou_get_history = hou_get_history;
  window.hou_add_search = hou_add_search;
  window.hou_get_searches = hou_get_searches;
  window.hou_check_pattern = hou_check_pattern;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hou_init_common);
  } else {
    hou_init_common();
  }
})();
