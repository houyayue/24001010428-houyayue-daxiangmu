/*
姓名：侯雅月 | 学号：24001010428
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
文件说明：汽车资讯详情页脚本（URLSearchParams 读取 id、阅读量自增、相关推荐）
*/

(function () {
  "use strict";

  var hou_state = {
    hou_id: 0,
    hou_article: null
  };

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

  function hou_read_id() {
    var hou_value = new URLSearchParams(window.location.search).get("id");
    var hou_text = String(hou_value || "").trim();
    if (!/^\d+$/.test(hou_text)) {
      return 0;
    }
    var hou_num = Number(hou_text);
    return hou_num > 0 && hou_num <= Number.MAX_SAFE_INTEGER ? hou_num : 0;
  }

  function hou_show_error(hou_message) {
    console.error("[hou_article_detail] " + hou_message);
    var hou_loading = document.getElementById("hou_detail_loading");
    if (hou_loading) {
      hou_loading.classList.add("hou_hidden");
    }
    var hou_article = document.getElementById("hou_detail_article");
    if (hou_article) {
      hou_article.classList.add("hou_hidden");
    }
    var hou_error_text = document.getElementById("hou_detail_error_text");
    if (hou_error_text) {
      hou_error_text.textContent = hou_message;
    }
    var hou_error = document.getElementById("hou_detail_error");
    if (hou_error) {
      hou_error.classList.remove("hou_hidden");
    }
    document.title = "资讯打开失败 · 汽车之家";
  }

  function hou_render_article(hou_article) {
    document.title = hou_article.hou_title + " · 汽车之家";

    document.getElementById("hou_detail_category").textContent = hou_article.hou_category || "资讯";
    document.getElementById("hou_detail_title").textContent = hou_article.hou_title || "";
    document.getElementById("hou_detail_crumb").textContent = hou_article.hou_title || "资讯详情";
    document.getElementById("hou_detail_time").textContent = hou_format_date(hou_article.hou_create_time);
    document.getElementById("hou_detail_views").textContent = Number(hou_article.hou_view_count || 0);

    var hou_cover = document.getElementById("hou_detail_cover");
    hou_cover.src = hou_cover_path(hou_article.hou_cover);
    hou_cover.alt = hou_article.hou_title || "资讯封面";

    var hou_lines = String(hou_article.hou_content || "").split("\n");
    var hou_html = "";
    hou_lines.forEach(function (hou_line) {
      var hou_text = hou_line.trim();
      if (hou_text) {
        hou_html += "<p>" + window.hou_escape_html(hou_text) + "</p>";
      }
    });
    if (!hou_html) {
      hou_html = "<p>暂无正文内容。</p>";
    }
    document.getElementById("hou_detail_content").innerHTML = hou_html;

    var hou_loading = document.getElementById("hou_detail_loading");
    if (hou_loading) {
      hou_loading.classList.add("hou_hidden");
    }
    document.getElementById("hou_detail_article").classList.remove("hou_hidden");
  }

  function hou_add_view() {
    var hou_db = window.hou_get_client();
    if (!hou_db) {
      return;
    }
    hou_db
      .rpc("hou_article_view", { p_id: Number(hou_state.hou_id) })
      .then(function (hou_result) {
        if (hou_result.error) {
          console.error("[hou_article_detail] 阅读量自增失败", hou_result.error);
          return;
        }
        console.log("[hou_article_detail] 阅读量自增成功", hou_result.data);
        var hou_view_el = document.getElementById("hou_detail_views");
        if (hou_view_el && hou_state.hou_article) {
          hou_view_el.textContent = Number(hou_state.hou_article.hou_view_count || 0) + 1;
        }
      })
      .catch(function (hou_error) {
        console.error("[hou_article_detail] 阅读量自增异常", hou_error);
      });
  }

  function hou_render_related(hou_rows) {
    var hou_grid = document.getElementById("hou_related_grid");
    if (!hou_grid) {
      return;
    }
    var hou_html = "";
    hou_rows.forEach(function (hou_row) {
      hou_html +=
        '<a class="hou_related_card" href="article-detail.html?id=' +
        encodeURIComponent(hou_row.hou_id) +
        '">' +
        '<div class="hou_related_cover">' +
        '<img src="' +
        hou_cover_path(hou_row.hou_cover) +
        '" alt="' +
        window.hou_escape_html(hou_row.hou_title) +
        '" loading="lazy">' +
        "</div>" +
        '<div class="hou_related_body">' +
        '<h3 class="hou_related_title">' +
        window.hou_escape_html(hou_row.hou_title) +
        "</h3>" +
        '<div class="hou_related_meta">' +
        '<span><i class="iconfont icon-zuijinliulan"></i>' +
        window.hou_escape_html(hou_row.hou_view_count) +
        " 阅读</span>" +
        "<span>" +
        hou_format_date(hou_row.hou_create_time) +
        "</span>" +
        "</div></div></a>";
    });
    hou_grid.innerHTML = hou_html;
    document.getElementById("hou_detail_related").classList.remove("hou_hidden");
  }

  function hou_load_related(hou_article) {
    var hou_db = window.hou_get_client();
    if (!hou_db) {
      return;
    }
    hou_db
      .from("hou_article")
      .select("hou_id,hou_title,hou_cover,hou_category,hou_view_count,hou_create_time")
      .eq("hou_category", hou_article.hou_category)
      .neq("hou_id", hou_article.hou_id)
      .order("hou_create_time", { ascending: false })
      .limit(3)
      .then(function (hou_result) {
        if (hou_result.error) {
          console.error("[hou_article_detail] 相关推荐查询失败", hou_result.error);
          return;
        }
        console.log("[hou_article_detail] 相关推荐查询成功", hou_result.data);
        var hou_rows = hou_result.data || [];
        if (hou_rows.length) {
          hou_render_related(hou_rows);
        }
      })
      .catch(function (hou_error) {
        console.error("[hou_article_detail] 相关推荐查询异常", hou_error);
      });
  }

  function hou_load_article() {
    hou_state.hou_id = hou_read_id();
    if (!hou_state.hou_id) {
      hou_show_error("链接中缺少有效的资讯编号，请从资讯列表进入。");
      return;
    }

    var hou_db = window.hou_get_client();
    if (!hou_db) {
      hou_show_error("数据服务初始化失败，请稍后重试。");
      return;
    }

    hou_db
      .from("hou_article")
      .select("*")
      .eq("hou_id", hou_state.hou_id)
      .single()
      .then(function (hou_result) {
        if (hou_result.error || !hou_result.data) {
          console.error("[hou_article_detail] 查询 hou_article 失败", hou_result.error);
          hou_show_error("没有找到编号为 " + hou_state.hou_id + " 的资讯，可能已被删除。");
          return;
        }
        console.log("[hou_article_detail] 查询 hou_article 成功", hou_result.data);
        hou_state.hou_article = hou_result.data;
        hou_render_article(hou_result.data);
        hou_load_related(hou_result.data);
        hou_add_view();
      })
      .catch(function (hou_error) {
        console.error("[hou_article_detail] 查询 hou_article 异常", hou_error);
        hou_show_error("资讯加载失败，请检查网络后重试。");
      });
  }

  function hou_init() {
    if (!window.hou_get_client || !window.hou_asset || !window.hou_escape_html) {
      console.error("[hou_article_detail] hou_common.js 未加载，页面初始化失败");
      return;
    }
    hou_load_article();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hou_init);
  } else {
    hou_init();
  }
})();
