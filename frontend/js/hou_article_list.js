/*
姓名：侯雅月 | 学号：24001010428
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
文件说明：汽车资讯列表页脚本（分类筛选 + Supabase 分页查询）
*/

(function () {
  "use strict";

  var HOU_PAGE_SIZE = 8;
  var HOU_CATEGORIES = ["全部", "新车", "行业", "导购", "评测", "用车"];

  var hou_state = {
    hou_category: "全部",
    hou_page: 1,
    hou_total: 0
  };

  // 请求序号：快速切换分类/页码时丢弃过期响应
  var hou_request_seq = 0;

  function hou_pad(hou_num) {
    return hou_num < 10 ? "0" + hou_num : String(hou_num);
  }

  function hou_format_date(hou_value) {
    if (!hou_value) {
      return "--";
    }
    var hou_date = new Date(hou_value);
    if (isNaN(hou_date.getTime())) {
      return String(hou_value).slice(0, 10);
    }
    return (
      hou_date.getFullYear() + "-" + hou_pad(hou_date.getMonth() + 1) + "-" + hou_pad(hou_date.getDate())
    );
  }

  // 本地封面：hou_article_01 ~ 10.svg，超出范围按 10 循环取图
  function hou_cover_path(hou_cover) {
    var hou_name = String(hou_cover || "").trim();
    var hou_match = /^hou_article_(\d+)\.svg$/.exec(hou_name);
    if (hou_match) {
      var hou_index = Number(hou_match[1]);
      if (hou_index > 10) {
        hou_index = ((hou_index - 1) % 10) + 1;
      }
      return window.hou_asset("hou_article_" + hou_pad(hou_index) + ".svg");
    }
    return window.hou_asset(hou_name);
  }

  function hou_summary(hou_content) {
    var hou_text = String(hou_content || "").replace(/\s+/g, " ").trim();
    return hou_text.length > 80 ? hou_text.slice(0, 80) + "…" : hou_text;
  }

  function hou_set_state(hou_mode) {
    var hou_loading = document.getElementById("hou_article_loading");
    var hou_empty = document.getElementById("hou_article_empty");
    if (!hou_loading || !hou_empty) {
      return;
    }
    hou_loading.classList.toggle("hou_hidden", hou_mode !== "loading");
    hou_empty.classList.toggle("hou_hidden", hou_mode !== "empty");
  }

  function hou_render_filters() {
    var hou_box = document.getElementById("hou_article_filter");
    if (!hou_box) {
      return;
    }
    var hou_html = '<span class="hou_article_filter_label">分类：</span>';
    HOU_CATEGORIES.forEach(function (hou_item) {
      hou_html +=
        '<button class="hou_filter_btn' +
        (hou_item === hou_state.hou_category ? " hou_active" : "") +
        '" type="button" data-category="' +
        hou_item +
        '">' +
        hou_item +
        "</button>";
    });
    hou_box.innerHTML = hou_html;
    Array.prototype.forEach.call(hou_box.querySelectorAll(".hou_filter_btn"), function (hou_btn) {
      hou_btn.addEventListener("click", function () {
        var hou_category = hou_btn.getAttribute("data-category");
        if (hou_category === hou_state.hou_category) {
          return;
        }
        hou_state.hou_category = hou_category;
        hou_state.hou_page = 1;
        hou_render_filters();
        hou_load_list();
      });
    });
  }

  function hou_render_cards(hou_rows) {
    var hou_grid = document.getElementById("hou_article_grid");
    if (!hou_grid) {
      return;
    }
    var hou_html = "";
    hou_rows.forEach(function (hou_row) {
      hou_html +=
        '<a class="hou_article_card" href="article-detail.html?id=' +
        encodeURIComponent(hou_row.hou_id) +
        '">' +
        '<div class="hou_article_card_cover">' +
        '<img src="' +
        hou_cover_path(hou_row.hou_cover) +
        '" alt="' +
        window.hou_escape_html(hou_row.hou_title) +
        '" loading="lazy">' +
        '<span class="hou_article_card_tag">' +
        window.hou_escape_html(hou_row.hou_category) +
        "</span>" +
        "</div>" +
        '<div class="hou_article_card_body">' +
        '<h3 class="hou_article_card_title">' +
        window.hou_escape_html(hou_row.hou_title) +
        "</h3>" +
        '<p class="hou_article_card_desc">' +
        window.hou_escape_html(hou_summary(hou_row.hou_content)) +
        "</p>" +
        '<div class="hou_article_card_meta">' +
        '<span class="hou_article_card_views"><i class="iconfont icon-zuijinliulan"></i><b>' +
        window.hou_escape_html(hou_row.hou_view_count) +
        "</b> 阅读</span>" +
        "<span>" +
        hou_format_date(hou_row.hou_create_time) +
        "</span>" +
        "</div></div></a>";
    });
    hou_grid.innerHTML = hou_html;
  }

  function hou_render_pagination() {
    var hou_box = document.getElementById("hou_article_pagination");
    if (!hou_box) {
      return;
    }
    if (hou_state.hou_total <= 0) {
      hou_box.innerHTML = "";
      return;
    }
    var hou_total_pages = Math.max(1, Math.ceil(hou_state.hou_total / HOU_PAGE_SIZE));
    var hou_html =
      '<button class="hou_page_btn" type="button" data-page="' +
      (hou_state.hou_page - 1) +
      '"' +
      (hou_state.hou_page <= 1 ? " disabled" : "") +
      ">上一页</button>";
    for (var hou_index = 1; hou_index <= hou_total_pages; hou_index++) {
      hou_html +=
        '<button class="hou_page_btn' +
        (hou_index === hou_state.hou_page ? " hou_active" : "") +
        '" type="button" data-page="' +
        hou_index +
        '">' +
        hou_index +
        "</button>";
    }
    hou_html +=
      '<button class="hou_page_btn" type="button" data-page="' +
      (hou_state.hou_page + 1) +
      '"' +
      (hou_state.hou_page >= hou_total_pages ? " disabled" : "") +
      ">下一页</button>";
    hou_html += '<span class="hou_page_info">共 ' + hou_state.hou_total + " 条 / " + hou_total_pages + " 页</span>";
    hou_box.innerHTML = hou_html;
  }

  function hou_bind_pagination() {
    var hou_box = document.getElementById("hou_article_pagination");
    if (!hou_box) {
      return;
    }
    hou_box.addEventListener("click", function (hou_event) {
      var hou_btn = hou_event.target && hou_event.target.closest ? hou_event.target.closest(".hou_page_btn") : null;
      if (!hou_btn || hou_btn.disabled) {
        return;
      }
      var hou_page = Number(hou_btn.getAttribute("data-page"));
      if (!hou_page || hou_page === hou_state.hou_page) {
        return;
      }
      hou_state.hou_page = hou_page;
      hou_load_list();
    });
  }

  function hou_load_list() {
    var hou_db = window.hou_get_client();
    if (!hou_db) {
      console.error("[hou_article_list] Supabase 客户端初始化失败，无法查询资讯");
      hou_set_state("empty");
      return;
    }

    hou_set_state("loading");
    var hou_request_id = ++hou_request_seq;
    var hou_from = (hou_state.hou_page - 1) * HOU_PAGE_SIZE;
    var hou_query = hou_db.from("hou_article").select("*", { count: "exact" });
    if (hou_state.hou_category !== "全部") {
      hou_query = hou_query.eq("hou_category", hou_state.hou_category);
    }
    hou_query = hou_query
      .order("hou_create_time", { ascending: false })
      .range(hou_from, hou_from + HOU_PAGE_SIZE - 1);

    hou_query
      .then(function (hou_result) {
        if (hou_request_id !== hou_request_seq) {
          return;
        }
        if (hou_result.error) {
          console.error("[hou_article_list] 查询 hou_article 失败", hou_result.error);
          hou_set_state("empty");
          return;
        }
        console.log("[hou_article_list] 查询 hou_article 成功", {
          hou_category: hou_state.hou_category,
          hou_page: hou_state.hou_page,
          hou_count: hou_result.count,
          hou_rows: hou_result.data
        });

        hou_state.hou_total = hou_result.count || 0;
        var hou_total_pages = Math.max(1, Math.ceil(hou_state.hou_total / HOU_PAGE_SIZE));
        if (hou_state.hou_page > hou_total_pages) {
          hou_state.hou_page = hou_total_pages;
          hou_load_list();
          return;
        }

        var hou_rows = hou_result.data || [];
        hou_render_cards(hou_rows);
        hou_render_pagination();
        hou_set_state(hou_rows.length ? "" : "empty");

        var hou_total_el = document.getElementById("hou_article_total");
        if (hou_total_el) {
          hou_total_el.textContent = hou_state.hou_total;
        }
      })
      .catch(function (hou_error) {
        if (hou_request_id !== hou_request_seq) {
          return;
        }
        console.error("[hou_article_list] 查询 hou_article 异常", hou_error);
        hou_set_state("empty");
      });
  }

  function hou_init() {
    if (!window.hou_get_client || !window.hou_asset || !window.hou_escape_html) {
      console.error("[hou_article_list] hou_common.js 未加载，页面初始化失败");
      return;
    }
    hou_render_filters();
    hou_bind_pagination();
    hou_load_list();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hou_init);
  } else {
    hou_init();
  }
})();
