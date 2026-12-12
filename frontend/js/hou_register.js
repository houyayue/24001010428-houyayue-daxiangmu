/*
姓名：侯雅月 | 学号：24001010428
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
文件说明：注册页逻辑（逐项校验、Supabase 注册、注册结果处理）
*/

(function () {
  "use strict";

  var HOU_PHONE_REG = /^1[3-9]\d{9}$/;
  var HOU_EMAIL_REG = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var HOU_PASSWORD_REG = /^[A-Za-z0-9_]{6,20}$/;

  function hou_set_error(hou_id, hou_message) {
    var hou_el = document.getElementById(hou_id);
    if (hou_el) {
      hou_el.textContent = hou_message || "";
    }
  }

  function hou_clear_errors() {
    [
      "hou_register_nickname_error",
      "hou_register_phone_error",
      "hou_register_email_error",
      "hou_register_password_error",
      "hou_register_password2_error",
      "hou_register_error"
    ].forEach(function (hou_id) {
      hou_set_error(hou_id, "");
    });
  }

  function hou_read_form() {
    return {
      hou_nickname: document.getElementById("hou_register_nickname").value.trim(),
      hou_phone: document.getElementById("hou_register_phone").value.trim(),
      hou_email: document.getElementById("hou_register_email").value.trim(),
      hou_password: document.getElementById("hou_register_password").value,
      hou_password2: document.getElementById("hou_register_password2").value
    };
  }

  function hou_validate(hou_value) {
    hou_clear_errors();
    var hou_first_error = "";

    if (!hou_value.hou_nickname) {
      hou_set_error("hou_register_nickname_error", "请输入昵称");
      hou_first_error = hou_first_error || "请输入昵称";
    } else if (hou_value.hou_nickname.length < 2 || hou_value.hou_nickname.length > 20) {
      hou_set_error("hou_register_nickname_error", "昵称长度需为 2-20 个字符");
      hou_first_error = hou_first_error || "昵称长度不正确";
    }

    if (!hou_value.hou_phone) {
      hou_set_error("hou_register_phone_error", "请输入手机号");
      hou_first_error = hou_first_error || "请输入手机号";
    } else if (!HOU_PHONE_REG.test(hou_value.hou_phone)) {
      hou_set_error("hou_register_phone_error", "手机号格式不正确，请填写 11 位大陆手机号");
      hou_first_error = hou_first_error || "手机号格式不正确";
    }

    if (!hou_value.hou_email) {
      hou_set_error("hou_register_email_error", "请输入邮箱");
      hou_first_error = hou_first_error || "请输入邮箱";
    } else if (!HOU_EMAIL_REG.test(hou_value.hou_email)) {
      hou_set_error("hou_register_email_error", "邮箱格式不正确，例如 name@example.com");
      hou_first_error = hou_first_error || "邮箱格式不正确";
    }

    if (!hou_value.hou_password) {
      hou_set_error("hou_register_password_error", "请输入密码");
      hou_first_error = hou_first_error || "请输入密码";
    } else if (!HOU_PASSWORD_REG.test(hou_value.hou_password)) {
      hou_set_error("hou_register_password_error", "密码需为 6-20 位字母、数字或下划线");
      hou_first_error = hou_first_error || "密码格式不正确";
    }

    if (!hou_value.hou_password2) {
      hou_set_error("hou_register_password2_error", "请再次输入密码");
      hou_first_error = hou_first_error || "请再次输入密码";
    } else if (hou_value.hou_password2 !== hou_value.hou_password) {
      hou_set_error("hou_register_password2_error", "两次输入的密码不一致");
      hou_first_error = hou_first_error || "两次输入的密码不一致";
    }

    if (hou_first_error) {
      window.hou_toast(hou_first_error, true);
      return false;
    }
    return true;
  }

  function hou_set_loading(hou_loading) {
    var hou_btn = document.getElementById("hou_register_submit");
    if (!hou_btn) {
      return;
    }
    hou_btn.disabled = hou_loading;
    hou_btn.textContent = hou_loading ? "注册中…" : "立即注册";
  }

  function hou_map_error(hou_error) {
    var hou_message = hou_error && hou_error.message ? hou_error.message : "";
    if (/already registered|already exists|user already/i.test(hou_message)) {
      return "该邮箱已注册，请直接登录";
    }
    if (/password/i.test(hou_message) && /least|length|weak/i.test(hou_message)) {
      return "密码强度不足，需为 6-20 位字母、数字或下划线";
    }
    if (/rate limit|too many/i.test(hou_message)) {
      return "操作过于频繁，请稍后再试";
    }
    return hou_message ? "注册失败：" + hou_message : "注册失败，请稍后重试";
  }

  function hou_show_notice() {
    var hou_notice = document.getElementById("hou_register_notice");
    if (!hou_notice) {
      return;
    }
    hou_notice.innerHTML = '注册成功，请前往邮箱完成验证后 <a href="login.html">登录</a>。';
    hou_notice.classList.remove("hou_hidden");
    window.hou_toast("注册成功，请前往邮箱完成验证后登录");
  }

  function hou_submit(hou_event) {
    hou_event.preventDefault();
    var hou_value = hou_read_form();
    if (!hou_validate(hou_value)) {
      return;
    }
    var hou_db = window.hou_get_client();
    if (!hou_db) {
      window.hou_toast("注册服务不可用，请刷新页面重试", true);
      return;
    }

    hou_set_loading(true);
    hou_db.auth
      .signUp({
        email: hou_value.hou_email,
        password: hou_value.hou_password,
        options: {
          data: {
            hou_nickname: hou_value.hou_nickname,
            hou_phone: hou_value.hou_phone
          }
        }
      })
      .then(function (hou_res) {
        console.log("[hou_register] signUp 返回", hou_res);
        if (hou_res.error) {
          var hou_message = hou_map_error(hou_res.error);
          console.error("[hou_register] 注册失败", hou_res.error);
          hou_set_error("hou_register_error", hou_message);
          window.hou_toast(hou_message, true);
          hou_set_loading(false);
          return;
        }
        var hou_user = hou_res.data && hou_res.data.user ? hou_res.data.user : null;
        var hou_session = hou_res.data && hou_res.data.session ? hou_res.data.session : null;
        console.log("[hou_register] 注册成功", { hou_user: hou_user, hou_has_session: !!hou_session });

        if (hou_session && hou_session.access_token) {
          window.hou_set_token(hou_session.access_token);
          window.hou_set_user({
            hou_id: hou_user ? hou_user.id : "",
            hou_email: hou_value.hou_email,
            hou_nickname: hou_value.hou_nickname,
            hou_role: "user"
          });
          window.hou_toast("注册成功");
          setTimeout(function () {
            window.location.href = "index.html";
          }, 300);
          return;
        }

        hou_show_notice();
        hou_set_loading(false);
      })
      .catch(function (hou_error) {
        console.error("[hou_register] 注册请求异常", hou_error);
        hou_set_error("hou_register_error", "注册失败，请检查网络后重试");
        window.hou_toast("注册失败，请检查网络后重试", true);
        hou_set_loading(false);
      });
  }

  function hou_init_register() {
    var hou_form = document.getElementById("hou_register_form");
    if (!hou_form) {
      return;
    }
    hou_form.addEventListener("submit", hou_submit);
    console.log("[hou_register] 注册页初始化完成", null);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hou_init_register);
  } else {
    hou_init_register();
  }
})();
