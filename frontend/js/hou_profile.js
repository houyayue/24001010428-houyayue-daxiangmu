/*
姓名：侯雅月 | 学号：24001010428
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
文件说明：个人中心逻辑（登录校验、账号信息渲染、浏览历史、搜索记录、退出登录）
*/

(function () {
  "use strict";

  function hou_build_view(hou_user, hou_profile) {
    var hou_auth_user = hou_user || {};
    var hou_meta = hou_auth_user.user_metadata || {};
    var hou_app = hou_auth_user.app_metadata || {};
    var hou_data = hou_profile || {};
    var hou_cached = window.hou_get_user() || {};
    var hou_email = hou_auth_user.email || hou_data.hou_email || hou_cached.hou_email || "--";
    var hou_nickname =
      hou_data.hou_nickname ||
      hou_meta.hou_nickname ||
      hou_cached.hou_nickname ||
      (hou_email !== "--" ? hou_email.split("@")[0] : "车主");

    return {
      hou_id: hou_auth_user.id || hou_data.hou_id || hou_cached.hou_id || "",
      hou_email: hou_email,
      hou_nickname: hou_nickname,
      hou_phone: hou_data.hou_phone || hou_meta.hou_phone || hou_auth_user.phone || hou_cached.hou_phone || "未绑定",
      hou_role: hou_data.hou_role || hou_app.hou_role || hou_cached.hou_role || "user"
    };
  }

  function hou_render_account(hou_user, hou_profile) {
    var hou_view = hou_build_view(hou_user, hou_profile);
    var hou_nickname_el = document.getElementById("hou_profile_nickname");
    var hou_email_el = document.getElementById("hou_profile_email");
    var hou_phone_el = document.getElementById("hou_profile_phone");
    var hou_role_el = document.getElementById("hou_profile_role");
    var hou_is_admin = hou_view.hou_role === "admin";

    if (hou_nickname_el) {
      hou_nickname_el.textContent = hou_view.hou_nickname;
    }
    if (hou_email_el) {
      hou_email_el.textContent = hou_view.hou_email;
    }
    if (hou_phone_el) {
      hou_phone_el.textContent = hou_view.hou_phone;
    }
    if (hou_role_el) {
      hou_role_el.textContent = hou_is_admin ? "管理员" : "普通用户";
      hou_role_el.className = "hou_tag" + (hou_is_admin ? "" : " hou_tag_gray");
    }

    window.hou_set_user({
      hou_id: hou_view.hou_id,
      hou_email: hou_view.hou_email,
      hou_nickname: hou_view.hou_nickname,
      hou_role: hou_view.hou_role
    });
    console.log("[hou_profile] 账号信息渲染完成", hou_view);
  }

  function hou_render_history() {
    var hou_box = document.getElementById("hou_history_list");
    if (!hou_box) {
      return;
    }
    var hou_list = window.hou_get_history();
    console.log("[hou_profile] 浏览历史数据", hou_list);

    if (!hou_list.length) {
      hou_box.innerHTML =
        '<div class="hou_empty hou_history_empty">暂无浏览记录，去 <a class="hou_text_red" href="car-list.html">车型列表</a> 逛逛吧</div>';
      return;
    }

    var hou_html = "";
    hou_list.forEach(function (hou_item) {
      var hou_brand = hou_item.hou_brand || "汽车之家";
      var hou_series = hou_item.hou_series || hou_brand;
      var hou_price_text = window.hou_format_price
        ? window.hou_format_price(hou_item.hou_price)
        : hou_item.hou_price || "--";
      hou_html +=
        '<a class="hou_history_card" href="car-detail.html?id=' +
        encodeURIComponent(hou_item.hou_id) +
        '">' +
        '<img class="hou_history_cover" src="' +
        window.hou_escape_html(window.hou_asset(hou_item.hou_cover)) +
        '" alt="' +
        window.hou_escape_html(hou_series) +
        '">' +
        '<div class="hou_history_body">' +
        '<div class="hou_history_name">' +
        window.hou_escape_html(hou_series) +
        "</div>" +
        '<div class="hou_history_brand">' +
        window.hou_escape_html(hou_brand) +
        "</div>" +
        '<div class="hou_price">' +
        window.hou_escape_html(hou_price_text) +
        "</div>" +
        "</div></a>";
    });
    hou_box.innerHTML = hou_html;
  }

  function hou_render_searches() {
    var hou_box = document.getElementById("hou_search_list");
    if (!hou_box) {
      return;
    }
    var hou_list = window.hou_get_searches();
    console.log("[hou_profile] 搜索记录数据", hou_list);

    if (!hou_list.length) {
      hou_box.innerHTML = '<div class="hou_empty">暂无搜索记录，试试搜索你感兴趣的车型</div>';
      return;
    }

    hou_box.innerHTML = hou_list
      .map(function (hou_keyword) {
        return (
          '<a class="hou_search_tag" href="car-list.html?kw=' +
          encodeURIComponent(hou_keyword) +
          '">' +
          window.hou_escape_html(hou_keyword) +
          "</a>"
        );
      })
      .join("");
  }

  function hou_bind_logout() {
    var hou_btn = document.getElementById("hou_profile_logout");
    if (!hou_btn) {
      return;
    }
    hou_btn.addEventListener("click", function () {
      var hou_db = window.hou_get_client();
      hou_btn.disabled = true;
      hou_btn.textContent = "退出中…";
      var hou_done = function () {
        window.hou_clear_token();
        console.log("[hou_profile] 已退出登录", null);
        window.hou_toast("已退出登录");
        setTimeout(function () {
          window.location.href = "index.html";
        }, 300);
      };
      if (!hou_db) {
        hou_done();
        return;
      }
      hou_db.auth
        .signOut()
        .then(function (hou_res) {
          console.log("[hou_profile] signOut 返回", hou_res);
          hou_done();
        })
        .catch(function (hou_error) {
          console.error("[hou_profile] 退出登录请求异常", hou_error);
          hou_done();
        });
    });
  }

  function hou_load_account(hou_db) {
    hou_db.auth
      .getUser()
      .then(function (hou_res) {
        console.log("[hou_profile] auth.getUser 返回", hou_res);
        if (hou_res.error || !hou_res.data || !hou_res.data.user) {
          console.error("[hou_profile] 获取用户信息失败", hou_res.error);
          if (window.hou_get_user()) {
            hou_render_account(null, null);
            return;
          }
          window.hou_toast("登录状态已失效，请重新登录", true);
          window.hou_clear_token();
          setTimeout(function () {
            window.location.href = "login.html";
          }, 600);
          return;
        }
        var hou_user = hou_res.data.user;
        window
          .hou_select("hou_profiles", function (hou_query) {
            return hou_query.eq("hou_id", hou_user.id).maybeSingle();
          })
          .then(function (hou_profile) {
            console.log("[hou_profile] hou_profiles 用户档案", hou_profile);
            hou_render_account(hou_user, hou_profile);
          })
          .catch(function (hou_error) {
            console.error("[hou_profile] 查询 hou_profiles 失败，使用登录信息兜底", hou_error);
            hou_render_account(hou_user, null);
          });
      })
      .catch(function (hou_error) {
        console.error("[hou_profile] 获取用户信息请求异常", hou_error);
        if (window.hou_get_user()) {
          hou_render_account(null, null);
          return;
        }
        window.hou_toast("获取用户信息失败，请稍后重试", true);
      });
  }

  function hou_init_profile() {
    if (!window.hou_get_token()) {
      console.error("[hou_profile] 未检测到 hou_token，跳转登录页", null);
      window.hou_redirect_login();
      return;
    }
    var hou_db = window.hou_get_client();
    if (!hou_db) {
      console.error("[hou_profile] Supabase 客户端初始化失败", null);
      window.hou_toast("服务初始化失败，请刷新页面重试", true);
      return;
    }

    hou_render_history();
    hou_render_searches();
    hou_bind_logout();
    hou_load_account(hou_db);
    console.log("[hou_profile] 个人中心初始化完成", null);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hou_init_profile);
  } else {
    hou_init_profile();
  }
})();
