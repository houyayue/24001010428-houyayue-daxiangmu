/*
姓名：侯雅月 | 学号：24001010428
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
文件说明：登录页逻辑（表单校验、Supabase 邮箱密码登录、登录态写入、跳转）
*/

(function () {
  "use strict";

  var HOU_EMAIL_REG = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var HOU_PASSWORD_REG = /^[A-Za-z0-9_]{6,20}$/;

  function hou_set_error(hou_id, hou_message) {
    var hou_el = document.getElementById(hou_id);
    if (hou_el) {
      hou_el.textContent = hou_message || "";
    }
  }

  function hou_clear_errors() {
    ["hou_login_email_error", "hou_login_password_error", "hou_login_error"].forEach(function (hou_id) {
      hou_set_error(hou_id, "");
    });
  }

  function hou_read_form() {
    return {
      hou_email: document.getElementById("hou_login_email").value.trim(),
      hou_password: document.getElementById("hou_login_password").value
    };
  }

  function hou_validate(hou_value) {
    hou_clear_errors();
    var hou_first_error = "";

    if (!hou_value.hou_email) {
      hou_set_error("hou_login_email_error", "请输入邮箱");
      hou_first_error = hou_first_error || "请输入邮箱";
    } else if (!HOU_EMAIL_REG.test(hou_value.hou_email)) {
      hou_set_error("hou_login_email_error", "邮箱格式不正确，例如 name@example.com");
      hou_first_error = hou_first_error || "邮箱格式不正确";
    }

    if (!hou_value.hou_password) {
      hou_set_error("hou_login_password_error", "请输入密码");
      hou_first_error = hou_first_error || "请输入密码";
    } else if (!HOU_PASSWORD_REG.test(hou_value.hou_password)) {
      hou_set_error("hou_login_password_error", "密码需为 6-20 位字母、数字或下划线");
      hou_first_error = hou_first_error || "密码格式不正确";
    }

    if (hou_first_error) {
      window.hou_toast(hou_first_error, true);
      return false;
    }
    return true;
  }

  function hou_set_loading(hou_loading) {
    var hou_btn = document.getElementById("hou_login_submit");
    if (!hou_btn) {
      return;
    }
    hou_btn.disabled = hou_loading;
    hou_btn.textContent = hou_loading ? "登录中…" : "立即登录";
  }

  function hou_map_error(hou_error) {
    var hou_message = hou_error && hou_error.message ? hou_error.message : "";
    if (/invalid login credentials/i.test(hou_message)) {
      return "邮箱或密码错误";
    }
    if (/email not confirmed/i.test(hou_message)) {
      return "邮箱尚未验证，请先前往邮箱完成验证";
    }
    if (/rate limit|too many/i.test(hou_message)) {
      return "操作过于频繁，请稍后再试";
    }
    return hou_message ? "登录失败：" + hou_message : "登录失败，请稍后重试";
  }

  function hou_resolve_redirect() {
    var hou_params = new URLSearchParams(window.location.search);
    var hou_redirect = hou_params.get("redirect") || "";
    if (!hou_redirect) {
      return "index.html";
    }
    var hou_file = hou_redirect.split("?")[0].split("#")[0].split("/").pop();
    if (/^[A-Za-z0-9_.\-]+\.html$/.test(hou_file)) {
      return hou_file;
    }
    return "index.html";
  }

  function hou_after_login(hou_session, hou_profile) {
    var hou_user = hou_session.user || {};
    var hou_meta = hou_user.user_metadata || {};
    var hou_app = hou_user.app_metadata || {};
    var hou_profile_data = hou_profile || {};
    var hou_email = hou_user.email || "";
    var hou_role = hou_profile_data.hou_role || hou_app.hou_role || "user";
    var hou_nickname =
      hou_profile_data.hou_nickname || hou_meta.hou_nickname || (hou_email || "车主").split("@")[0];
    var hou_redirect = hou_resolve_redirect();

    window.hou_set_user({
      hou_id: hou_user.id,
      hou_email: hou_email,
      hou_nickname: hou_nickname,
      hou_role: hou_role
    });
    console.log("[hou_login] 登录成功，已写入登录态", {
      hou_id: hou_user.id,
      hou_email: hou_email,
      hou_role: hou_role,
      hou_redirect: hou_redirect
    });
    window.hou_toast("登录成功");
    setTimeout(function () {
      window.location.href = hou_redirect;
    }, 200);
  }

  function hou_submit(hou_event) {
    hou_event.preventDefault();
    var hou_value = hou_read_form();
    if (!hou_validate(hou_value)) {
      return;
    }
    var hou_db = window.hou_get_client();
    if (!hou_db) {
      window.hou_toast("登录服务不可用，请刷新页面重试", true);
      return;
    }

    hou_set_loading(true);
    hou_db.auth
      .signInWithPassword({ email: hou_value.hou_email, password: hou_value.hou_password })
      .then(function (hou_res) {
        console.log("[hou_login] signInWithPassword 返回", hou_res);
        if (hou_res.error || !hou_res.data || !hou_res.data.session) {
          var hou_message = hou_map_error(hou_res.error);
          console.error("[hou_login] 登录失败", hou_res.error);
          hou_set_error("hou_login_error", hou_message);
          window.hou_toast(hou_message, true);
          hou_set_loading(false);
          return;
        }
        var hou_session = hou_res.data.session;
        window.hou_set_token(hou_session.access_token);
        window
          .hou_select("hou_profiles", function (hou_query) {
            return hou_query.eq("hou_id", hou_session.user.id).maybeSingle();
          })
          .then(function (hou_profile) {
            console.log("[hou_login] 用户档案", hou_profile);
            hou_after_login(hou_session, hou_profile);
          })
          .catch(function (hou_error) {
            console.error("[hou_login] 查询 hou_profiles 失败，使用默认角色", hou_error);
            hou_after_login(hou_session, null);
          });
      })
      .catch(function (hou_error) {
        console.error("[hou_login] 登录请求异常", hou_error);
        hou_set_error("hou_login_error", "登录失败，请检查网络后重试");
        window.hou_toast("登录失败，请检查网络后重试", true);
        hou_set_loading(false);
      });
  }

  function hou_init_login() {
    var hou_form = document.getElementById("hou_login_form");
    if (!hou_form) {
      return;
    }
    hou_form.addEventListener("submit", hou_submit);
    console.log("[hou_login] 登录页初始化完成", null);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hou_init_login);
  } else {
    hou_init_login();
  }
})();
