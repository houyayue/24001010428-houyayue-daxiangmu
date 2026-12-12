/*
姓名：侯雅月 | 学号：24001010428
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
文件说明：后台资讯管理脚本（列表查询、分页、新增编辑删除）
*/

(function () {
  "use strict";

  var HOU_ARTICLE_PAGE_SIZE = 8;

  var hou_article_state = {
    hou_page: 1,
    hou_keyword: "",
    hou_category: "",
    hou_total: 0,
    hou_rows: [],
    hou_editing: null,
    hou_saving: false
  };

  function hou_article_el(hou_id) {
    return document.getElementById(hou_id);
  }

  function hou_article_show_error(hou_message) {
    var hou_box = hou_article_el("hou_article_error");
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

  function hou_article_format_time(hou_value) {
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

  function hou_article_render_rows() {
    var hou_tbody = hou_article_el("hou_article_tbody");
    if (!hou_tbody) {
      return;
    }
    if (!hou_article_state.hou_rows.length) {
      hou_tbody.innerHTML = '<tr><td colspan="6" class="hou_table_empty">暂无符合条件的资讯</td></tr>';
      return;
    }
    var hou_html = "";
    hou_article_state.hou_rows.forEach(function (hou_row) {
      hou_html +=
        "<tr>" +
        '<td><img class="hou_admin_cover" src="' +
        hou_escape_html(hou_asset(hou_row.hou_cover)) +
        '" alt="' +
        hou_escape_html(hou_row.hou_title) +
        '"></td>' +
        '<td><span class="hou_admin_article_title" title="' +
        hou_escape_html(hou_row.hou_title) +
        '">' +
        hou_escape_html(hou_row.hou_title) +
        "</span></td>" +
        '<td><span class="hou_admin_badge">' +
        hou_escape_html(hou_row.hou_category) +
        "</span></td>" +
        "<td>" +
        Number(hou_row.hou_view_count || 0).toLocaleString("zh-CN") +
        "</td>" +
        "<td>" +
        hou_article_format_time(hou_row.hou_create_time) +
        "</td>" +
        '<td><div class="hou_table_actions">' +
        '<button class="hou_btn hou_btn_small hou_btn_ghost hou_article_edit" type="button" data-id="' +
        hou_row.hou_id +
        '">编辑</button>' +
        '<button class="hou_btn hou_btn_small hou_btn_danger hou_article_delete" type="button" data-id="' +
        hou_row.hou_id +
        '">删除</button>' +
        "</div></td>" +
        "</tr>";
    });
    hou_tbody.innerHTML = hou_html;
  }

  function hou_article_load() {
    var hou_db = hou_get_client();
    if (!hou_db) {
      hou_article_show_error("Supabase 客户端初始化失败，请刷新页面重试");
      return;
    }
    hou_article_show_error("");
    var hou_query = hou_db.from("hou_article").select("*", { count: "exact" });
    var hou_kw = hou_article_state.hou_keyword.replace(/[(),"\\%]/g, "").trim();
    if (hou_kw) {
      hou_query = hou_query.ilike("hou_title", "%" + hou_kw + "%");
    }
    if (hou_article_state.hou_category) {
      hou_query = hou_query.eq("hou_category", hou_article_state.hou_category);
    }
    var hou_start = (hou_article_state.hou_page - 1) * HOU_ARTICLE_PAGE_SIZE;
    var hou_end = hou_start + HOU_ARTICLE_PAGE_SIZE - 1;
    hou_query
      .order("hou_id", { ascending: false })
      .range(hou_start, hou_end)
      .then(function (hou_res) {
        if (hou_res.error) {
          throw hou_res.error;
        }
        console.log("[hou_admin_article] 资讯列表数据", hou_res.data, "总数", hou_res.count);
        hou_article_state.hou_rows = hou_res.data || [];
        hou_article_state.hou_total = hou_res.count || 0;
        var hou_pages = Math.max(1, Math.ceil(hou_article_state.hou_total / HOU_ARTICLE_PAGE_SIZE));
        if (hou_article_state.hou_page > hou_pages) {
          hou_article_state.hou_page = hou_pages;
          hou_article_load();
          return;
        }
        hou_article_render_rows();
        hou_admin_pagination(hou_article_el("hou_article_pagination"), {
          page: hou_article_state.hou_page,
          pageSize: HOU_ARTICLE_PAGE_SIZE,
          total: hou_article_state.hou_total,
          onChange: function (hou_target) {
            hou_article_state.hou_page = hou_target;
            hou_article_load();
          }
        });
      })
      .catch(function (hou_error) {
        console.error("[hou_admin_article] 加载资讯列表失败", hou_error);
        var hou_tbody = hou_article_el("hou_article_tbody");
        if (hou_tbody) {
          hou_tbody.innerHTML = '<tr><td colspan="6" class="hou_table_empty">资讯数据加载失败</td></tr>';
        }
        hou_article_show_error("资讯列表加载失败：" + ((hou_error && hou_error.message) || "请稍后重试"));
      });
  }

  function hou_article_fill_cover_options() {
    var hou_select = hou_article_el("hou_article_form_cover");
    if (!hou_select || hou_select.options.length) {
      return;
    }
    var hou_html = "";
    for (var hou_i = 1; hou_i <= 20; hou_i++) {
      var hou_name = "hou_car_" + (hou_i < 10 ? "0" : "") + hou_i + ".jpg";
      hou_html += '<option value="' + hou_name + '">' + hou_name + "</option>";
    }
    hou_select.innerHTML = hou_html;
  }

  function hou_article_set_cover(hou_value) {
    var hou_select = hou_article_el("hou_article_form_cover");
    if (!hou_select) {
      return;
    }
    var hou_cover = hou_value || "hou_article_01.svg";
    var hou_exists = false;
    Array.prototype.forEach.call(hou_select.options, function (hou_option) {
      if (hou_option.value === hou_cover) {
        hou_exists = true;
      }
    });
    if (!hou_exists) {
      var hou_extra = document.createElement("option");
      hou_extra.value = hou_cover;
      hou_extra.textContent = hou_cover;
      hou_select.appendChild(hou_extra);
    }
    hou_select.value = hou_cover;
  }

  function hou_article_set_value(hou_id, hou_value) {
    var hou_el = hou_article_el(hou_id);
    if (hou_el) {
      hou_el.value = hou_value === null || typeof hou_value === "undefined" ? "" : hou_value;
    }
  }

  function hou_article_open_modal(hou_row) {
    hou_article_state.hou_editing = hou_row || null;
    hou_article_fill_cover_options();
    hou_article_set_value("hou_article_form_title", hou_row ? hou_row.hou_title : "");
    hou_article_set_cover(hou_row ? hou_row.hou_cover : "hou_article_01.svg");
    hou_article_set_value("hou_article_form_category", hou_row ? hou_row.hou_category : "新车");
    hou_article_set_value("hou_article_form_content", hou_row ? hou_row.hou_content : "");
    hou_article_set_value("hou_article_form_view", hou_row ? hou_row.hou_view_count : "");
    var hou_view_wrap = hou_article_el("hou_article_view_wrap");
    if (hou_view_wrap) {
      if (hou_row) {
        hou_view_wrap.classList.remove("hou_hidden");
      } else {
        hou_view_wrap.classList.add("hou_hidden");
      }
    }
    var hou_title = hou_article_el("hou_article_modal_title");
    if (hou_title) {
      hou_title.textContent = hou_row ? "编辑资讯" : "新增资讯";
    }
    var hou_error = hou_article_el("hou_article_form_error");
    if (hou_error) {
      hou_error.textContent = "";
    }
    var hou_mask = hou_article_el("hou_article_modal_mask");
    if (hou_mask) {
      hou_mask.classList.remove("hou_hidden");
    }
  }

  function hou_article_close_modal() {
    var hou_mask = hou_article_el("hou_article_modal_mask");
    if (hou_mask) {
      hou_mask.classList.add("hou_hidden");
    }
    hou_article_state.hou_editing = null;
  }

  function hou_article_read_form() {
    var hou_payload = {
      hou_title: hou_article_el("hou_article_form_title").value.trim(),
      hou_cover: hou_article_el("hou_article_form_cover").value || "hou_article_01.svg",
      hou_category: hou_article_el("hou_article_form_category").value,
      hou_content: hou_article_el("hou_article_form_content").value.trim()
    };
    if (hou_article_state.hou_editing) {
      hou_payload.hou_view_count = Number(hou_article_el("hou_article_form_view").value) || 0;
    }
    return hou_payload;
  }

  function hou_article_save() {
    if (hou_article_state.hou_saving) {
      return;
    }
    var hou_payload = hou_article_read_form();
    var hou_error = hou_article_el("hou_article_form_error");
    if (!hou_payload.hou_title) {
      if (hou_error) {
        hou_error.textContent = "请填写资讯标题";
      }
      hou_toast("请填写资讯标题", true);
      return;
    }
    if (!hou_payload.hou_content) {
      if (hou_error) {
        hou_error.textContent = "请填写资讯正文";
      }
      hou_toast("请填写资讯正文", true);
      return;
    }
    var hou_editing = hou_article_state.hou_editing;
    var hou_task;
    if (hou_editing) {
      hou_task = hou_write("hou_article", "update", hou_payload, function (hou_query) {
        return hou_query.eq("hou_id", hou_editing.hou_id);
      });
    } else {
      hou_task = hou_write("hou_article", "insert", hou_payload);
    }
    hou_article_state.hou_saving = true;
    var hou_btn = hou_article_el("hou_article_save");
    if (hou_btn) {
      hou_btn.disabled = true;
      hou_btn.textContent = "保存中…";
    }
    hou_task
      .then(function (hou_data) {
        console.log("[hou_admin_article] 保存资讯成功", hou_data);
        hou_article_state.hou_saving = false;
        if (hou_btn) {
          hou_btn.disabled = false;
          hou_btn.textContent = "保存";
        }
        hou_article_close_modal();
        hou_toast(hou_editing ? "资讯已更新" : "资讯已新增");
        hou_article_load();
      })
      .catch(function (hou_error_obj) {
        console.error("[hou_admin_article] 保存资讯失败", hou_error_obj);
        hou_article_state.hou_saving = false;
        if (hou_btn) {
          hou_btn.disabled = false;
          hou_btn.textContent = "保存";
        }
        if (hou_error) {
          hou_error.textContent = "保存失败：" + ((hou_error_obj && hou_error_obj.message) || "数据库错误");
        }
        hou_toast("保存失败，请查看弹窗中的错误信息", true);
      });
  }

  function hou_article_find_row(hou_id) {
    var hou_found = null;
    hou_article_state.hou_rows.forEach(function (hou_row) {
      if (String(hou_row.hou_id) === String(hou_id)) {
        hou_found = hou_row;
      }
    });
    return hou_found;
  }

  function hou_article_delete(hou_row) {
    if (!hou_row) {
      return;
    }
    var hou_ok = window.confirm("确定删除资讯「" + (hou_row.hou_title || "") + "」吗？删除后不可恢复。");
    if (!hou_ok) {
      return;
    }
    var hou_db = hou_get_client();
    if (!hou_db) {
      hou_toast("Supabase 客户端不可用", true);
      return;
    }
    hou_db
      .from("hou_article")
      .delete()
      .eq("hou_id", hou_row.hou_id)
      .then(function (hou_res) {
        if (hou_res.error) {
          throw hou_res.error;
        }
        console.log("[hou_admin_article] 删除资讯成功", hou_row.hou_id);
        hou_toast("资讯已删除");
        if (hou_article_state.hou_rows.length === 1 && hou_article_state.hou_page > 1) {
          hou_article_state.hou_page -= 1;
        }
        hou_article_load();
      })
      .catch(function (hou_error) {
        console.error("[hou_admin_article] 删除资讯失败", hou_error);
        hou_article_show_error("删除失败：" + ((hou_error && hou_error.message) || "数据库错误"));
        hou_toast("删除失败，请稍后重试", true);
      });
  }

  function hou_admin_init() {
    var hou_keyword = hou_article_el("hou_article_keyword");
    var hou_category = hou_article_el("hou_article_category_filter");
    var hou_search = hou_article_el("hou_article_search");
    var hou_add = hou_article_el("hou_article_add");
    var hou_tbody = hou_article_el("hou_article_tbody");
    var hou_mask = hou_article_el("hou_article_modal_mask");
    var hou_close = hou_article_el("hou_article_modal_close");
    var hou_cancel = hou_article_el("hou_article_cancel");
    var hou_save = hou_article_el("hou_article_save");

    function hou_article_do_search() {
      hou_article_state.hou_keyword = hou_keyword ? hou_keyword.value.trim() : "";
      hou_article_state.hou_category = hou_category ? hou_category.value : "";
      hou_article_state.hou_page = 1;
      hou_article_load();
    }

    if (hou_search) {
      hou_search.addEventListener("click", hou_article_do_search);
    }
    if (hou_keyword) {
      hou_keyword.addEventListener("keydown", function (hou_event) {
        if (hou_event.key === "Enter") {
          hou_event.preventDefault();
          hou_article_do_search();
        }
      });
    }
    if (hou_category) {
      hou_category.addEventListener("change", hou_article_do_search);
    }
    if (hou_add) {
      hou_add.addEventListener("click", function () {
        hou_article_open_modal(null);
      });
    }
    if (hou_close) {
      hou_close.addEventListener("click", hou_article_close_modal);
    }
    if (hou_cancel) {
      hou_cancel.addEventListener("click", hou_article_close_modal);
    }
    if (hou_mask) {
      hou_mask.addEventListener("click", function (hou_event) {
        if (hou_event.target === hou_mask) {
          hou_article_close_modal();
        }
      });
    }
    if (hou_save) {
      hou_save.addEventListener("click", hou_article_save);
    }
    if (hou_tbody) {
      hou_tbody.addEventListener("click", function (hou_event) {
        var hou_btn = hou_event.target.closest ? hou_event.target.closest("button[data-id]") : null;
        if (!hou_btn) {
          return;
        }
        var hou_row = hou_article_find_row(hou_btn.getAttribute("data-id"));
        if (!hou_row) {
          return;
        }
        if (hou_btn.classList.contains("hou_article_edit")) {
          hou_article_open_modal(hou_row);
        } else if (hou_btn.classList.contains("hou_article_delete")) {
          hou_article_delete(hou_row);
        }
      });
    }
    hou_article_load();
  }

  window.hou_admin_init = hou_admin_init;

  hou_admin_guard()
    .then(function () {
      hou_admin_sidebar("article");
      hou_admin_page_info();
      hou_admin_init();
    })
    .catch(function () {});
})();
