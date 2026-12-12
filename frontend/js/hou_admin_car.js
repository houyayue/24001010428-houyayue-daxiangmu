/*
姓名：侯雅月 | 学号：24001010428
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
文件说明：后台车型管理脚本（列表查询、分页、新增编辑删除、AI 口碑生成）
*/

(function () {
  "use strict";

  var HOU_CAR_PAGE_SIZE = 8;

  var hou_car_state = {
    hou_page: 1,
    hou_keyword: "",
    hou_type: "",
    hou_total: 0,
    hou_rows: [],
    hou_editing: null,
    hou_saving: false,
    hou_ai_loading: false
  };

  function hou_car_el(hou_id) {
    return document.getElementById(hou_id);
  }

  function hou_car_show_error(hou_message) {
    var hou_box = hou_car_el("hou_car_error");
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

  function hou_car_render_rows() {
    var hou_tbody = hou_car_el("hou_car_tbody");
    if (!hou_tbody) {
      return;
    }
    if (!hou_car_state.hou_rows.length) {
      hou_tbody.innerHTML = '<tr><td colspan="10" class="hou_table_empty">暂无符合条件的车型</td></tr>';
      return;
    }
    var hou_html = "";
    hou_car_state.hou_rows.forEach(function (hou_row) {
      var hou_displacement = Number(hou_row.hou_displacement || 0);
      var hou_disp_text = hou_displacement > 0 ? hou_displacement.toFixed(1) + " L" : "—";
      var hou_comment = hou_row.hou_ai_comment || "暂无口碑";
      hou_html +=
        "<tr>" +
        '<td><img class="hou_admin_cover" src="' +
        hou_escape_html(hou_asset(hou_row.hou_cover)) +
        '" alt="' +
        hou_escape_html(hou_row.hou_series) +
        '"></td>' +
        "<td>" +
        hou_escape_html(hou_row.hou_brand) +
        "</td>" +
        "<td>" +
        hou_escape_html(hou_row.hou_series) +
        "</td>" +
        '<td class="hou_text_red">' +
        hou_format_price(hou_row.hou_price) +
        "</td>" +
        '<td><span class="hou_admin_badge">' +
        hou_escape_html(hou_row.hou_car_type) +
        "</span></td>" +
        "<td>" +
        hou_disp_text +
        "</td>" +
        "<td>" +
        (hou_row.hou_is_hot
          ? '<span class="hou_admin_badge hou_admin_badge_hot">热门</span>'
          : '<span class="hou_admin_badge hou_admin_badge_off">普通</span>') +
        "</td>" +
        "<td>" +
        Number(hou_row.hou_view_count || 0).toLocaleString("zh-CN") +
        "</td>" +
        '<td><div class="hou_admin_comment_text" title="' +
        hou_escape_html(hou_comment) +
        '">' +
        hou_escape_html(hou_comment) +
        "</div></td>" +
        '<td><div class="hou_table_actions">' +
        '<button class="hou_btn hou_btn_small hou_btn_ghost hou_car_edit" type="button" data-id="' +
        hou_row.hou_id +
        '">编辑</button>' +
        '<button class="hou_btn hou_btn_small hou_btn_danger hou_car_delete" type="button" data-id="' +
        hou_row.hou_id +
        '">删除</button>' +
        "</div></td>" +
        "</tr>";
    });
    hou_tbody.innerHTML = hou_html;
  }

  function hou_car_load() {
    var hou_db = hou_get_client();
    if (!hou_db) {
      hou_car_show_error("Supabase 客户端初始化失败，请刷新页面重试");
      return;
    }
    hou_car_show_error("");
    var hou_query = hou_db.from("hou_car").select("*", { count: "exact" });
    var hou_kw = hou_car_state.hou_keyword.replace(/[(),"\\%]/g, "").trim();
    if (hou_kw) {
      hou_query = hou_query.or(
        'hou_brand.ilike."%' + hou_kw + '%",hou_series.ilike."%' + hou_kw + '%"'
      );
    }
    if (hou_car_state.hou_type) {
      hou_query = hou_query.eq("hou_car_type", hou_car_state.hou_type);
    }
    var hou_start = (hou_car_state.hou_page - 1) * HOU_CAR_PAGE_SIZE;
    var hou_end = hou_start + HOU_CAR_PAGE_SIZE - 1;
    hou_query
      .order("hou_id", { ascending: false })
      .range(hou_start, hou_end)
      .then(function (hou_res) {
        if (hou_res.error) {
          throw hou_res.error;
        }
        console.log("[hou_admin_car] 车型列表数据", hou_res.data, "总数", hou_res.count);
        hou_car_state.hou_rows = hou_res.data || [];
        hou_car_state.hou_total = hou_res.count || 0;
        var hou_pages = Math.max(1, Math.ceil(hou_car_state.hou_total / HOU_CAR_PAGE_SIZE));
        if (hou_car_state.hou_page > hou_pages) {
          hou_car_state.hou_page = hou_pages;
          hou_car_load();
          return;
        }
        hou_car_render_rows();
        hou_admin_pagination(hou_car_el("hou_car_pagination"), {
          page: hou_car_state.hou_page,
          pageSize: HOU_CAR_PAGE_SIZE,
          total: hou_car_state.hou_total,
          onChange: function (hou_target) {
            hou_car_state.hou_page = hou_target;
            hou_car_load();
          }
        });
      })
      .catch(function (hou_error) {
        console.error("[hou_admin_car] 加载车型列表失败", hou_error);
        var hou_tbody = hou_car_el("hou_car_tbody");
        if (hou_tbody) {
          hou_tbody.innerHTML = '<tr><td colspan="10" class="hou_table_empty">车型数据加载失败</td></tr>';
        }
        hou_car_show_error("车型列表加载失败：" + ((hou_error && hou_error.message) || "请稍后重试"));
      });
  }

  function hou_car_fill_cover_options() {
    var hou_select = hou_car_el("hou_car_form_cover");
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

  function hou_car_set_cover(hou_value) {
    var hou_select = hou_car_el("hou_car_form_cover");
    if (!hou_select) {
      return;
    }
    var hou_cover = hou_value || "hou_car_01.svg";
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

  function hou_car_set_value(hou_id, hou_value) {
    var hou_el = hou_car_el(hou_id);
    if (hou_el) {
      hou_el.value = hou_value === null || typeof hou_value === "undefined" ? "" : hou_value;
    }
  }

  function hou_car_fill_form(hou_row) {
    var hou_config = (hou_row && hou_row.hou_config) || {};
    hou_car_set_value("hou_car_form_brand", hou_row ? hou_row.hou_brand : "");
    hou_car_set_value("hou_car_form_series", hou_row ? hou_row.hou_series : "");
    hou_car_set_value("hou_car_form_price", hou_row ? hou_row.hou_price : "");
    hou_car_set_cover(hou_row ? hou_row.hou_cover : "hou_car_01.svg");
    hou_car_set_value("hou_car_form_type", hou_row ? hou_row.hou_car_type : "SUV");
    hou_car_set_value("hou_car_form_displacement", hou_row ? hou_row.hou_displacement : "0");
    hou_car_set_value("hou_car_form_hot", hou_row && hou_row.hou_is_hot ? "true" : "false");
    hou_car_set_value("hou_car_form_seats", hou_config.hou_seats);
    hou_car_set_value("hou_car_form_fuel", hou_config.hou_fuel);
    hou_car_set_value("hou_car_form_power", hou_config.hou_power);
    hou_car_set_value("hou_car_form_range", hou_config.hou_range);
    hou_car_set_value("hou_car_form_gearbox", hou_config.hou_gearbox);
    hou_car_set_value("hou_car_form_highlight", hou_config.hou_highlight);
    hou_car_set_value("hou_car_form_comment", hou_row ? hou_row.hou_ai_comment : "");
  }

  function hou_car_open_modal(hou_row) {
    hou_car_state.hou_editing = hou_row || null;
    hou_car_fill_cover_options();
    hou_car_fill_form(hou_row);
    var hou_title = hou_car_el("hou_car_modal_title");
    if (hou_title) {
      hou_title.textContent = hou_row ? "编辑车型 · " + hou_row.hou_series : "新增车型";
    }
    var hou_ai_btn = hou_car_el("hou_car_ai_btn");
    var hou_ai_tip = hou_car_el("hou_car_ai_tip");
    if (hou_ai_btn && hou_ai_tip) {
      if (hou_row) {
        hou_ai_btn.classList.remove("hou_hidden");
        hou_ai_tip.classList.add("hou_hidden");
      } else {
        hou_ai_btn.classList.add("hou_hidden");
        hou_ai_tip.classList.remove("hou_hidden");
        hou_ai_tip.textContent = "新增车型保存后可调用 AI 生成口碑";
      }
    }
    var hou_error = hou_car_el("hou_car_form_error");
    if (hou_error) {
      hou_error.textContent = "";
    }
    var hou_mask = hou_car_el("hou_car_modal_mask");
    if (hou_mask) {
      hou_mask.classList.remove("hou_hidden");
    }
  }

  function hou_car_close_modal() {
    var hou_mask = hou_car_el("hou_car_modal_mask");
    if (hou_mask) {
      hou_mask.classList.add("hou_hidden");
    }
    hou_car_state.hou_editing = null;
  }

  function hou_car_read_form() {
    var hou_config = {
      hou_seats: Number(hou_car_el("hou_car_form_seats").value) || 5,
      hou_fuel: hou_car_el("hou_car_form_fuel").value.trim(),
      hou_power: hou_car_el("hou_car_form_power").value.trim(),
      hou_range: hou_car_el("hou_car_form_range").value.trim(),
      hou_gearbox: hou_car_el("hou_car_form_gearbox").value.trim(),
      hou_highlight: hou_car_el("hou_car_form_highlight").value.trim()
    };
    return {
      hou_brand: hou_car_el("hou_car_form_brand").value.trim(),
      hou_series: hou_car_el("hou_car_form_series").value.trim(),
      hou_price: Number(hou_car_el("hou_car_form_price").value),
      hou_cover: hou_car_el("hou_car_form_cover").value || "hou_car_01.svg",
      hou_car_type: hou_car_el("hou_car_form_type").value,
      hou_displacement: Number(hou_car_el("hou_car_form_displacement").value) || 0,
      hou_is_hot: hou_car_el("hou_car_form_hot").value === "true",
      hou_config: hou_config,
      hou_ai_comment: hou_car_el("hou_car_form_comment").value.trim()
    };
  }

  function hou_car_save() {
    if (hou_car_state.hou_saving) {
      return;
    }
    var hou_payload = hou_car_read_form();
    var hou_error = hou_car_el("hou_car_form_error");
    if (!hou_payload.hou_brand || !hou_payload.hou_series) {
      if (hou_error) {
        hou_error.textContent = "请填写品牌和车系";
      }
      hou_toast("请填写品牌和车系", true);
      return;
    }
    if (!(hou_payload.hou_price > 0)) {
      if (hou_error) {
        hou_error.textContent = "请填写大于 0 的价格";
      }
      hou_toast("请填写正确的价格", true);
      return;
    }
    var hou_editing = hou_car_state.hou_editing;
    var hou_task;
    if (hou_editing) {
      hou_task = hou_write("hou_car", "update", hou_payload, function (hou_query) {
        return hou_query.eq("hou_id", hou_editing.hou_id);
      });
    } else {
      hou_task = hou_write("hou_car", "insert", hou_payload);
    }
    hou_car_state.hou_saving = true;
    var hou_btn = hou_car_el("hou_car_save");
    if (hou_btn) {
      hou_btn.disabled = true;
      hou_btn.textContent = "保存中…";
    }
    hou_task
      .then(function (hou_data) {
        console.log("[hou_admin_car] 保存车型成功", hou_data);
        hou_car_state.hou_saving = false;
        if (hou_btn) {
          hou_btn.disabled = false;
          hou_btn.textContent = "保存";
        }
        hou_car_close_modal();
        hou_toast(hou_editing ? "车型已更新" : "车型已新增");
        hou_car_load();
      })
      .catch(function (hou_error_obj) {
        console.error("[hou_admin_car] 保存车型失败", hou_error_obj);
        hou_car_state.hou_saving = false;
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

  function hou_car_find_row(hou_id) {
    var hou_found = null;
    hou_car_state.hou_rows.forEach(function (hou_row) {
      if (String(hou_row.hou_id) === String(hou_id)) {
        hou_found = hou_row;
      }
    });
    return hou_found;
  }

  function hou_car_delete(hou_row) {
    if (!hou_row) {
      return;
    }
    var hou_ok = window.confirm(
      "确定删除车型「" + (hou_row.hou_brand || "") + " " + (hou_row.hou_series || "") + "」吗？删除后不可恢复。"
    );
    if (!hou_ok) {
      return;
    }
    var hou_db = hou_get_client();
    if (!hou_db) {
      hou_toast("Supabase 客户端不可用", true);
      return;
    }
    hou_db
      .from("hou_car")
      .delete()
      .eq("hou_id", hou_row.hou_id)
      .then(function (hou_res) {
        if (hou_res.error) {
          throw hou_res.error;
        }
        console.log("[hou_admin_car] 删除车型成功", hou_row.hou_id);
        hou_toast("车型已删除");
        if (hou_car_state.hou_rows.length === 1 && hou_car_state.hou_page > 1) {
          hou_car_state.hou_page -= 1;
        }
        hou_car_load();
      })
      .catch(function (hou_error) {
        console.error("[hou_admin_car] 删除车型失败", hou_error);
        hou_car_show_error("删除失败：" + ((hou_error && hou_error.message) || "数据库错误"));
        hou_toast("删除失败，请稍后重试", true);
      });
  }

  function hou_car_generate_comment() {
    if (!hou_car_state.hou_editing) {
      hou_toast("请先保存车型后再生成口碑", true);
      return;
    }
    if (hou_car_state.hou_ai_loading) {
      return;
    }
    var hou_btn = hou_car_el("hou_car_ai_btn");
    hou_car_state.hou_ai_loading = true;
    if (hou_btn) {
      hou_btn.disabled = true;
      hou_btn.textContent = "生成中…";
    }
    hou_call_function("hou-ai-car-comment", { hou_car_id: hou_car_state.hou_editing.hou_id })
      .then(function (hou_res) {
        if (hou_res && hou_res.code === 401) {
          console.error("[hou_admin_car] AI 口碑接口无权限", hou_res);
          hou_toast("无权限生成口碑，请重新登录", true);
          setTimeout(function () {
            window.location.href = "login.html";
          }, 900);
          return;
        }
        if (!hou_res || hou_res.code !== 0 || !hou_res.data || !hou_res.data.hou_ai_comment) {
          console.error("[hou_admin_car] AI 口碑生成失败", hou_res);
          hou_toast((hou_res && hou_res.message) || "AI 口碑生成失败", true);
          return;
        }
        var hou_textarea = hou_car_el("hou_car_form_comment");
        if (hou_textarea) {
          hou_textarea.value = hou_res.data.hou_ai_comment;
        }
        console.log("[hou_admin_car] AI 口碑生成结果", hou_res.data.hou_ai_comment);
        hou_toast("AI 口碑已生成，请确认后保存");
      })
      .catch(function (hou_error) {
        console.error("[hou_admin_car] AI 口碑请求失败", hou_error);
        hou_toast("AI 口碑生成失败，请稍后重试", true);
      })
      .then(function () {
        hou_car_state.hou_ai_loading = false;
        if (hou_btn) {
          hou_btn.disabled = false;
          hou_btn.textContent = "AI 生成车型口碑评价";
        }
      });
  }

  function hou_admin_init() {
    var hou_keyword = hou_car_el("hou_car_keyword");
    var hou_type = hou_car_el("hou_car_type_filter");
    var hou_search = hou_car_el("hou_car_search");
    var hou_add = hou_car_el("hou_car_add");
    var hou_tbody = hou_car_el("hou_car_tbody");
    var hou_mask = hou_car_el("hou_car_modal_mask");
    var hou_close = hou_car_el("hou_car_modal_close");
    var hou_cancel = hou_car_el("hou_car_cancel");
    var hou_save = hou_car_el("hou_car_save");
    var hou_ai_btn = hou_car_el("hou_car_ai_btn");

    function hou_car_do_search() {
      hou_car_state.hou_keyword = hou_keyword ? hou_keyword.value.trim() : "";
      hou_car_state.hou_type = hou_type ? hou_type.value : "";
      hou_car_state.hou_page = 1;
      hou_car_load();
    }

    if (hou_search) {
      hou_search.addEventListener("click", hou_car_do_search);
    }
    if (hou_keyword) {
      hou_keyword.addEventListener("keydown", function (hou_event) {
        if (hou_event.key === "Enter") {
          hou_event.preventDefault();
          hou_car_do_search();
        }
      });
    }
    if (hou_type) {
      hou_type.addEventListener("change", hou_car_do_search);
    }
    if (hou_add) {
      hou_add.addEventListener("click", function () {
        hou_car_open_modal(null);
      });
    }
    if (hou_close) {
      hou_close.addEventListener("click", hou_car_close_modal);
    }
    if (hou_cancel) {
      hou_cancel.addEventListener("click", hou_car_close_modal);
    }
    if (hou_mask) {
      hou_mask.addEventListener("click", function (hou_event) {
        if (hou_event.target === hou_mask) {
          hou_car_close_modal();
        }
      });
    }
    if (hou_save) {
      hou_save.addEventListener("click", hou_car_save);
    }
    if (hou_ai_btn) {
      hou_ai_btn.addEventListener("click", hou_car_generate_comment);
    }
    if (hou_tbody) {
      hou_tbody.addEventListener("click", function (hou_event) {
        var hou_btn = hou_event.target.closest ? hou_event.target.closest("button[data-id]") : null;
        if (!hou_btn) {
          return;
        }
        var hou_row = hou_car_find_row(hou_btn.getAttribute("data-id"));
        if (!hou_row) {
          return;
        }
        if (hou_btn.classList.contains("hou_car_edit")) {
          hou_car_open_modal(hou_row);
        } else if (hou_btn.classList.contains("hou_car_delete")) {
          hou_car_delete(hou_row);
        }
      });
    }
    hou_car_load();
  }

  window.hou_admin_init = hou_admin_init;

  hou_admin_guard()
    .then(function () {
      hou_admin_sidebar("car");
      hou_admin_page_info();
      hou_admin_init();
    })
    .catch(function () {});
})();
