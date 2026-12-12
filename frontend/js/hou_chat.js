/*
姓名：侯雅月 | 学号：24001010428
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
文件说明：全站悬浮 AI 聊天窗（8 个前台页面共用），调用 hou-ai-chat 接口
*/

(function () {
  "use strict";

  var hou_state = {
    hou_session_id: 0,
    hou_messages: [],
    hou_pending: false
  };

  function hou_save_state() {
    try {
      sessionStorage.setItem(
        "hou_chat_state",
        JSON.stringify({ hou_session_id: hou_state.hou_session_id, hou_messages: hou_state.hou_messages })
      );
    } catch (hou_error) {
      console.error("[hou_chat] 保存会话失败", hou_error);
    }
  }

  function hou_restore_state() {
    try {
      var hou_saved = JSON.parse(sessionStorage.getItem("hou_chat_state") || "null");
      if (hou_saved && Array.isArray(hou_saved.hou_messages)) {
        hou_state.hou_session_id = hou_saved.hou_session_id || 0;
        hou_state.hou_messages = hou_saved.hou_messages;
      }
    } catch (hou_error) {
      console.error("[hou_chat] 恢复会话失败", hou_error);
    }
  }

  function hou_build_dom() {
    var hou_root = document.createElement("div");
    hou_root.className = "hou_chat";
    hou_root.innerHTML =
      '<button class="hou_chat_toggle" id="hou_chat_toggle" type="button" title="AI 购车顾问">AI<span class="hou_chat_pulse"></span></button>' +
      '<section class="hou_chat_panel" id="hou_chat_panel" aria-hidden="true">' +
      '  <header class="hou_chat_head">' +
      "    <div><strong>AI 购车顾问</strong><span>DeepSeek · 汽车之家智能助手</span></div>" +
      '    <button class="hou_chat_close" id="hou_chat_close" type="button" aria-label="关闭">×</button>' +
      "  </header>" +
      '  <div class="hou_chat_body" id="hou_chat_body"></div>' +
      '  <div class="hou_chat_quick" id="hou_chat_quick">' +
      '    <button type="button">20万家用SUV推荐</button>' +
      '    <button type="button">纯电和混动怎么选</button>' +
      '    <button type="button">15万落地买什么车</button>' +
      "  </div>" +
      '  <form class="hou_chat_form" id="hou_chat_form">' +
      '    <input id="hou_chat_input" type="text" placeholder="输入你的购车问题…" autocomplete="off" maxlength="300">' +
      '    <button id="hou_chat_send" type="submit">发送</button>' +
      "  </form>" +
      "</section>";
    document.body.appendChild(hou_root);
  }

  function hou_render_messages() {
    var hou_body = document.getElementById("hou_chat_body");
    if (!hou_body) {
      return;
    }
    var hou_html = "";
    if (!hou_state.hou_messages.length) {
      hou_html =
        '<div class="hou_chat_msg hou_chat_msg_assistant"><div class="hou_chat_bubble">' +
        "你好，我是汽车之家 AI 购车顾问。告诉我你的预算、用车场景和偏好，我来帮你挑车。" +
        "</div></div>";
    }
    hou_state.hou_messages.forEach(function (hou_item) {
      var hou_role_class = hou_item.hou_role === "user" ? "hou_chat_msg_user" : "hou_chat_msg_assistant";
      var hou_error_class = hou_item.hou_error ? " hou_chat_msg_error" : "";
      hou_html +=
        '<div class="hou_chat_msg ' +
        hou_role_class +
        hou_error_class +
        '"><div class="hou_chat_bubble">' +
        window.hou_escape_html(hou_item.hou_content) +
        "</div></div>";
    });
    if (hou_state.hou_pending) {
      hou_html +=
        '<div class="hou_chat_msg hou_chat_msg_assistant" id="hou_chat_loading">' +
        '<div class="hou_chat_loading"><i></i><i></i><i></i></div></div>';
    }
    hou_body.innerHTML = hou_html;
    hou_body.scrollTop = hou_body.scrollHeight;
  }

  function hou_set_pending(hou_pending) {
    hou_state.hou_pending = hou_pending;
    var hou_send = document.getElementById("hou_chat_send");
    if (hou_send) {
      hou_send.disabled = hou_pending;
      hou_send.textContent = hou_pending ? "生成中" : "发送";
    }
    hou_render_messages();
  }

  function hou_append_message(hou_role, hou_content, hou_error) {
    hou_state.hou_messages.push({ hou_role: hou_role, hou_content: hou_content, hou_error: !!hou_error });
    hou_save_state();
    hou_render_messages();
  }

  function hou_send_message(hou_text) {
    var hou_message = String(hou_text || "").trim();
    if (!hou_message || hou_state.hou_pending) {
      return;
    }
    hou_append_message("user", hou_message, false);
    hou_set_pending(true);

    var hou_history = hou_state.hou_messages
      .filter(function (hou_item) {
        return !hou_item.hou_error;
      })
      .slice(0, -1)
      .slice(-10)
      .map(function (hou_item) {
        return { role: hou_item.hou_role, content: hou_item.hou_content };
      });

    window
      .hou_call_function("hou-ai-chat", {
        hou_message: hou_message,
        hou_session_id: hou_state.hou_session_id,
        hou_history: hou_history
      })
      .then(function (hou_result) {
        hou_set_pending(false);
        if (!hou_result || hou_result.code !== 0 || !hou_result.data) {
          var hou_err_msg = hou_result && hou_result.message ? hou_result.message : "AI 服务暂时不可用";
          console.error("[hou_chat] 接口返回错误", hou_result);
          hou_append_message("assistant", "抱歉，" + hou_err_msg, true);
          window.hou_toast(hou_err_msg, true);
          return;
        }
        hou_state.hou_session_id = hou_result.data.hou_session_id || hou_state.hou_session_id;
        hou_append_message("assistant", hou_result.data.hou_reply, false);
        hou_save_state();
      })
      .catch(function (hou_error) {
        hou_set_pending(false);
        console.error("[hou_chat] 请求失败", hou_error);
        hou_append_message("assistant", "网络请求失败，请检查网络后重试。", true);
        window.hou_toast("聊天请求失败，请稍后重试", true);
      });
  }

  function hou_bind_events() {
    var hou_toggle = document.getElementById("hou_chat_toggle");
    var hou_panel = document.getElementById("hou_chat_panel");
    var hou_close = document.getElementById("hou_chat_close");
    var hou_form = document.getElementById("hou_chat_form");
    var hou_input = document.getElementById("hou_chat_input");
    var hou_quick = document.getElementById("hou_chat_quick");

    if (hou_toggle && hou_panel) {
      hou_toggle.addEventListener("click", function () {
        var hou_open = hou_panel.classList.toggle("hou_chat_open");
        hou_panel.setAttribute("aria-hidden", hou_open ? "false" : "true");
        if (hou_open && hou_input) {
          hou_input.focus();
        }
      });
    }
    if (hou_close && hou_panel) {
      hou_close.addEventListener("click", function () {
        hou_panel.classList.remove("hou_chat_open");
        hou_panel.setAttribute("aria-hidden", "true");
      });
    }
    if (hou_form && hou_input) {
      hou_form.addEventListener("submit", function (hou_event) {
        hou_event.preventDefault();
        var hou_text = hou_input.value;
        hou_input.value = "";
        hou_send_message(hou_text);
      });
    }
    if (hou_quick) {
      Array.prototype.forEach.call(hou_quick.querySelectorAll("button"), function (hou_btn) {
        hou_btn.addEventListener("click", function () {
          hou_send_message(hou_btn.textContent);
        });
      });
    }
  }

  function hou_init_chat() {
    if (!window.hou_call_function) {
      console.error("[hou_chat] hou_common.js 未加载，聊天窗初始化失败");
      return;
    }
    hou_restore_state();
    hou_build_dom();
    hou_render_messages();
    hou_bind_events();
    console.log("[hou_chat] 聊天窗初始化完成", hou_state.hou_session_id);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hou_init_chat);
  } else {
    hou_init_chat();
  }
})();
