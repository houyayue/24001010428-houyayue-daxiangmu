/*
姓名：侯雅月 | 学号：24001010428
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
文件说明：后台用户管理脚本（列表查询、分页、禁用启用）
*/

(function () {
  "use strict";

  var HOU_USER_PAGE_SIZE = 10;

  var hou_user_state = {
    hou_page: 1,
    hou_keyword: "",
    hou_role: "",
    hou_status: "",
    hou_total: 0,
    hou_rows: [],
    hou_updating: false
  };

  function hou_user_el(hou_id) {
    return document.getElementById(hou_id);
  }

  function hou_user_show_error(hou_message) {
    var hou_box = hou_user_el("hou_user_error");
    if (!hou_box) {
      return;
    }
    if (hou_message) {
      hou_box.textContent = hou_message;
      hou_box.classList.remove("hou_hidden");
    } else {
      hou_box.textContent = "";
      hou_box.classList.add("hou_hidden");
    }
  }

  function hou_user_format_time(hou_value) {
    if (!hou_value) {
      return "--";
    }
    var hou_date = new Date(hou_value);
    if (isNaN(hou_date.getTime())) {
      return String(hou_value);
    }
    function hou_pad(hou_num) {
      return hou_num < 10 ? "0" + hou_num : String(hou_num);
    }
    return (
      hou_date.getFullYear() +
      "-" +
      hou_pad(hou_date.getMonth() + 1) +
      "-" +
      hou_pad(hou_date.getDate()) +
      " " +
      hou_pad(hou_date.getHours()) +
      ":" +
      hou_pad(hou_date.getMinutes())
    );
  }

  function hou_user_render_rows() {
    var hou_tbody = hou_user_el("hou_user_tbody");
    if (!hou_tbody) {
      return;
    }
    if (!hou_user_state.hou_rows.length) {
      hou_tbody.innerHTML = '<tr><td colspan="6" class="hou_table_empty">暂无符合条件的用户</td></tr>';
      return;
    }
    var hou_html = "";
    hou_user_state.hou_rows.forEach(function (hou_row) {
      var hou_is_active = hou_row.hou_status === "active";
      hou_html +=
        "<tr>" +
        "<td>" +
        hou_escape_html(hou_row.hou_nickname || "未命名用户") +
        "</td>" +
        "<td>" +
        hou_escape_html(hou_row.hou_phone || "--") +
        "</td>" +
        "<td>" +
        (hou_row.hou_role === "admin"
          ? '<span class="hou_admin_badge hou_admin_badge_admin">管理员</span>'
          : '<span class="hou_admin_badge">普通用户</span>') +
        "</td>" +
        "<td>" +
        (hou_is_active
          ? '<span class="hou_admin_badge hou_admin_badge_active">正常</span>'
          : '<span class="hou_admin_badge hou_admin_badge_off">已禁用</span>') +
        "</td>" +
        "<td>" +
        hou_user_format_time(hou_row.hou_created_at) +
        "</td>" +
        '<td><div class="hou_table_actions">' +
        '<button class="hou_btn hou_btn_small ' +
        (hou_is_active ? "hou_btn_danger" : "hou_btn_ghost") +
        ' hou_user_toggle" type="button" data-id="' +
        hou_row.hou_id +
        '">' +
        (hou_is_active ? "禁用" : "启用") +
        "</button>" +
        "</div></td>" +
        "</tr>";
    });
    hou_tbody.innerHTML = hou_html;
  }

  function hou_user_load() {
    var hou_db = hou_get_client();
    if (!hou_db) {
      hou_user_show_error("Supabase 客户端初始化失败，请刷新页面重试");
      return;
    }
    hou_user_show_error("");
    var hou_query = hou_db.from("hou_profiles").select("*", { count: "exact" });
    var hou_kw = hou_user_state.hou_keyword.replace(/[(),"\\%]/g, "").trim();
    if (hou_kw) {
      hou_query = hou_query.or(
        'hou_nickname.ilike."%' + hou_kw + '%",hou_phone.ilike."%' + hou_kw + '%"'
      );
    }
    if (hou_user_state.hou_role) {
      hou_query = hou_query.eq("hou_role", hou_user_state.hou_role);
    }
    if (hou_user_state.hou_status) {
      hou_query = hou_query.eq("hou_status", hou_user_state.hou_status);
    }
    var hou_start = (hou_user_state.hou_page - 1) * HOU_USER_PAGE_SIZE;
    var hou_end = hou_start + HOU_USER_PAGE_SIZE - 1;
    hou_query
      .order("hou_created_at", { ascending: false })
      .range(hou_start, hou_end)
      .then(function (hou_res) {
        if (hou_res.error) {
          throw hou_res.error;
        }
        console.log("[hou_admin_user] 用户列表数据", hou_res.data, "总数", hou_res.count);
        hou_user_state.hou_rows = hou_res.data || [];
        hou_user_state.hou_total = hou_res.count || 0;
        var hou_pages = Math.max(1, Math.ceil(hou_user_state.hou_total / HOU_USER_PAGE_SIZE));
        if (hou_user_state.hou_page > hou_pages) {
          hou_user_state.hou_page = hou_pages;
          hou_user_load();
          return;
        }
        hou_user_render_rows();
        hou_admin_pagination(hou_user_el("hou_user_pagination"), {
          page: hou_user_state.hou_page,
          pageSize: HOU_USER_PAGE_SIZE,
          total: hou_user_state.hou_total,
          onChange: function (hou_target) {
            hou_user_state.hou_page = hou_target;
            hou_user_load();
          }
        });
      })
      .catch(function (hou_error) {
        console.error("[hou_admin_user] 加载用户列表失败", hou_error);
        var hou_tbody = hou_user_el("hou_user_tbody");
        if (hou_tbody) {
          hou_tbody.innerHTML = '<tr><td colspan="6" class="hou_table_empty">用户数据加载失败</td></tr>';
        }
        hou_user_show_error("用户列表加载失败：" + ((hou_error && hou_error.message) || "请稍后重试"));
      });
  }

  function hou_user_find_row(hou_id) {
    var hou_found = null;
    hou_user_state.hou_rows.forEach(function (hou_row) {
      if (String(hou_row.hou_id) === String(hou_id)) {
        hou_found = hou_row;
      }
    });
    return hou_found;
  }

  function hou_user_toggle_status(hou_row) {
    if (!hou_row || hou_user_state.hou_updating) {
      return;
    }
    var hou_next = hou_row.hou_status === "active" ? "disabled" : "active";
    hou_user_state.hou_updating = true;
    hou_write("hou_profiles", "update", { hou_status: hou_next }, function (hou_query) {
      return hou_query.eq("hou_id", hou_row.hou_id);
    })
      .then(function (hou_data) {
        console.log("[hou_admin_user] 更新用户状态成功", hou_data);
        hou_user_state.hou_updating = false;
        hou_toast(hou_next === "active" ? "用户已启用" : "用户已禁用");
        hou_user_load();
      })
      .catch(function (hou_error) {
        console.error("[hou_admin_user] 更新用户状态失败", hou_error);
        hou_user_state.hou_updating = false;
        hou_user_show_error("更新状态失败：" + ((hou_error && hou_error.message) || "数据库错误"));
        hou_toast("更新用户状态失败，请稍后重试", true);
      });
  }

  function hou_admin_init() {
    var hou_keyword = hou_user_el("hou_user_keyword");
    var hou_role = hou_user_el("hou_user_role_filter");
    var hou_status = hou_user_el("hou_user_status_filter");
    var hou_search = hou_user_el("hou_user_search");
    var hou_tbody = hou_user_el("hou_user_tbody");

    function hou_user_do_search() {
      hou_user_state.hou_keyword = hou_keyword ? hou_keyword.value.trim() : "";
      hou_user_state.hou_role = hou_role ? hou_role.value : "";
      hou_user_state.hou_status = hou_status ? hou_status.value : "";
      hou_user_state.hou_page = 1;
      hou_user_load();
    }

    if (hou_search) {
      hou_search.addEventListener("click", hou_user_do_search);
    }
    if (hou_keyword) {
      hou_keyword.addEventListener("keydown", function (hou_event) {
        if (hou_event.key === "Enter") {
          hou_event.preventDefault();
          hou_user_do_search();
        }
      });
    }
    if (hou_role) {
      hou_role.addEventListener("change", hou_user_do_search);
    }
    if (hou_status) {
      hou_status.addEventListener("change", hou_user_do_search);
    }
    if (hou_tbody) {
      hou_tbody.addEventListener("click", function (hou_event) {
        var hou_btn = hou_event.target.closest ? hou_event.target.closest("button[data-id]") : null;
        if (!hou_btn || !hou_btn.classList.contains("hou_user_toggle")) {
          return;
        }
        var hou_row = hou_user_find_row(hou_btn.getAttribute("data-id"));
        if (hou_row) {
          hou_user_toggle_status(hou_row);
        }
      });
    }
    hou_user_load();
  }

  window.hou_admin_init = hou_admin_init;

  hou_admin_guard()
    .then(function () {
      hou_admin_sidebar("user");
      hou_admin_page_info();
      hou_admin_init();
    })
    .catch(function () {});
})();
