/*
姓名：侯雅月 | 学号：24001010428
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
文件说明：后台管理公共脚本（管理员鉴权、侧边栏渲染、分页组件）
*/

(function () {
  "use strict";

  var hou_admin_user = null;

  function hou_admin_guard() {
    if (!window.hou_get_token()) {
      console.error("[hou_admin] 未检测到 hou_token，跳转登录页");
      window.hou_redirect_login();
      return Promise.reject(new Error("未登录"));
    }
    var hou_db = window.hou_get_client();
    if (!hou_db) {
      window.hou_redirect_login();
      return Promise.reject(new Error("Supabase 客户端不可用"));
    }
    return hou_db.auth
      .getUser()
      .then(function (hou_res) {
        if (hou_res.error || !hou_res.data || !hou_res.data.user) {
          throw new Error("登录状态已失效");
        }
        var hou_user = hou_res.data.user;
        return hou_db
          .from("hou_profiles")
          .select("*")
          .eq("hou_id", hou_user.id)
          .maybeSingle()
          .then(function (hou_profile_res) {
            if (hou_profile_res.error) {
              console.error("[hou_admin] 查询管理员档案失败", hou_profile_res.error);
            }
            var hou_profile = hou_profile_res.data || {};
            var hou_role =
              (hou_user.app_metadata && hou_user.app_metadata.hou_role) || hou_profile.hou_role || "user";
            if (hou_role !== "admin") {
              throw new Error("当前账号不是管理员");
            }
            hou_admin_user = {
              hou_id: hou_user.id,
              hou_email: hou_user.email,
              hou_nickname: hou_profile.hou_nickname || (hou_user.email || "管理员").split("@")[0],
              hou_role: "admin"
            };
            window.hou_set_token(hou_user.id ? window.hou_get_token() : "");
            window.hou_set_user(hou_admin_user);
            console.log("[hou_admin] 管理员鉴权通过", hou_admin_user);
            return hou_admin_user;
          });
      })
      .catch(function (hou_error) {
        console.error("[hou_admin] 鉴权失败", hou_error);
        window.hou_toast((hou_error && hou_error.message) || "后台访问受限", true);
        window.hou_clear_token();
        setTimeout(function () {
          window.location.href = "login.html";
        }, 800);
        throw hou_error;
      });
  }

  function hou_admin_user_info() {
    return hou_admin_user || window.hou_get_user();
  }

  function hou_admin_sidebar(hou_active) {
    var hou_box = document.getElementById("hou_admin_sidebar");
    if (!hou_box) {
      return;
    }
    var hou_items = [
      { hou_key: "index", hou_href: "admin-index.html", hou_text: "仪表盘" },
      { hou_key: "car", hou_href: "admin-car.html", hou_text: "车型管理" },
      { hou_key: "article", hou_href: "admin-article.html", hou_text: "资讯管理" },
      { hou_key: "user", hou_href: "admin-user.html", hou_text: "用户管理" }
    ];
    var hou_html =
      '<div class="hou_admin_side_title">管理后台</div><nav class="hou_admin_side_nav">';
    hou_items.forEach(function (hou_item) {
      hou_html +=
        '<a href="' +
        hou_item.hou_href +
        '"' +
        (hou_item.hou_key === hou_active ? ' class="hou_active"' : "") +
        ">" +
        hou_item.hou_text +
        "</a>";
    });
    hou_html +=
      '</nav><a class="hou_admin_side_back" href="index.html">← 返回前台首页</a>' +
      '<div class="hou_admin_side_user" id="hou_admin_side_user"></div>';
    hou_box.innerHTML = hou_html;

    var hou_user = hou_admin_user_info();
    var hou_user_box = document.getElementById("hou_admin_side_user");
    if (hou_user_box && hou_user) {
      hou_user_box.innerHTML =
        "<span>当前管理员</span><strong>" +
        window.hou_escape_html(hou_user.hou_nickname || "管理员") +
        "</strong>";
    }
  }

  function hou_admin_page_info() {
    var hou_user = hou_admin_user_info();
    var hou_box = document.getElementById("hou_admin_page_user");
    if (hou_box && hou_user) {
      hou_box.textContent = (hou_user.hou_nickname || "管理员") + " · 已登录";
    }
  }

  // 通用分页渲染：hou_container 为容器，hou_options: {page, pageSize, total, onChange}
  function hou_admin_pagination(hou_container, hou_options) {
    if (!hou_container) {
      return;
    }
    var hou_page = hou_options.page;
    var hou_page_size = hou_options.pageSize;
    var hou_total = hou_options.total;
    var hou_pages = Math.max(1, Math.ceil(hou_total / hou_page_size));
    var hou_html = "";
    hou_html +=
      '<button class="hou_page_btn" type="button" data-page="' +
      (hou_page - 1) +
      '"' +
      (hou_page <= 1 ? " disabled" : "") +
      ">上一页</button>";
    var hou_start = Math.max(1, hou_page - 2);
    var hou_end = Math.min(hou_pages, hou_start + 4);
    hou_start = Math.max(1, hou_end - 4);
    for (var hou_i = hou_start; hou_i <= hou_end; hou_i++) {
      hou_html +=
        '<button class="hou_page_btn' +
        (hou_i === hou_page ? " hou_active" : "") +
        '" type="button" data-page="' +
        hou_i +
        '">' +
        hou_i +
        "</button>";
    }
    hou_html +=
      '<button class="hou_page_btn" type="button" data-page="' +
      (hou_page + 1) +
      '"' +
      (hou_page >= hou_pages ? " disabled" : "") +
      ">下一页</button>";
    hou_html += '<span class="hou_page_info">共 ' + hou_total + " 条 / " + hou_pages + " 页</span>";
    hou_container.className = "hou_pagination";
    hou_container.innerHTML = hou_html;
    Array.prototype.forEach.call(hou_container.querySelectorAll("button[data-page]"), function (hou_btn) {
      hou_btn.addEventListener("click", function () {
        var hou_target = Number(hou_btn.getAttribute("data-page"));
        if (hou_target >= 1 && hou_target <= hou_pages && hou_target !== hou_page) {
          hou_options.onChange(hou_target);
        }
      });
    });
  }

  window.hou_admin_guard = hou_admin_guard;
  window.hou_admin_sidebar = hou_admin_sidebar;
  window.hou_admin_page_info = hou_admin_page_info;
  window.hou_admin_user_info = hou_admin_user_info;
  window.hou_admin_pagination = hou_admin_pagination;
})();
