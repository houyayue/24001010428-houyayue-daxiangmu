/*
姓名：侯雅月 | 学号：24001010428
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
文件说明：车型列表页脚本（关键词/类别/价格筛选、排序、分页、Supabase 查询）
*/

(function () {
  "use strict";

  var HOU_PAGE_SIZE = 8;

  var hou_dom = {
    form: document.getElementById("hou_filter_form"),
    keyword: document.getElementById("hou_keyword"),
    type: document.getElementById("hou_type_filter"),
    price: document.getElementById("hou_price_filter"),
    sort: document.getElementById("hou_sort_filter"),
    count: document.getElementById("hou_list_count"),
    grid: document.getElementById("hou_car_grid"),
    loading: document.getElementById("hou_list_loading"),
    empty: document.getElementById("hou_list_empty"),
    pagination: document.getElementById("hou_pagination")
  };

  var hou_state = {
    hou_page: 1
  };

  function hou_get_params() {
    return {
      hou_kw: hou_dom.keyword.value.trim(),
      hou_type: hou_dom.type.value,
      hou_price: hou_dom.price.value,
      hou_sort: hou_dom.sort.value
    };
  }

  // 去除会破坏 PostgREST or 过滤语法的字符
  function hou_clean_keyword(hou_keyword) {
    return String(hou_keyword || "")
      .replace(/[,()%]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function hou_apply_price_filter(hou_query, hou_price) {
    if (hou_price === "below10") {
      return hou_query.lt("hou_price", 10);
    }
    if (hou_price === "10-20") {
      return hou_query.gte("hou_price", 10).lt("hou_price", 20);
    }
    if (hou_price === "20-30") {
      return hou_query.gte("hou_price", 20).lt("hou_price", 30);
    }
    if (hou_price === "above30") {
      return hou_query.gte("hou_price", 30);
    }
    return hou_query;
  }

  function hou_apply_sort(hou_query, hou_sort) {
    if (hou_sort === "price_asc") {
      return hou_query.order("hou_price", { ascending: true }).order("hou_id", { ascending: true });
    }
    if (hou_sort === "price_desc") {
      return hou_query.order("hou_price", { ascending: false }).order("hou_id", { ascending: true });
    }
    if (hou_sort === "hot") {
      return hou_query.order("hou_view_count", { ascending: false }).order("hou_id", { ascending: true });
    }
    return hou_query.order("hou_id", { ascending: true });
  }

  function hou_build_query(hou_params) {
    var hou_db = window.hou_get_client();
    if (!hou_db) {
      return null;
    }
    var hou_from = (hou_state.hou_page - 1) * HOU_PAGE_SIZE;
    var hou_to = hou_from + HOU_PAGE_SIZE - 1;
    var hou_query = hou_db.from("hou_car").select("*", { count: "exact" });
    var hou_kw = hou_clean_keyword(hou_params.hou_kw);

    if (hou_kw) {
      hou_query = hou_query.or(
        "hou_brand.ilike.%" + hou_kw + "%,hou_series.ilike.%" + hou_kw + "%"
      );
    }
    if (hou_params.hou_type) {
      hou_query = hou_query.eq("hou_car_type", hou_params.hou_type);
    }
    hou_query = hou_apply_price_filter(hou_query, hou_params.hou_price);
    hou_query = hou_apply_sort(hou_query, hou_params.hou_sort);
    return hou_query.range(hou_from, hou_to);
  }

  function hou_get_config_value(hou_car) {
    var hou_config = hou_car.hou_config && typeof hou_car.hou_config === "object" ? hou_car.hou_config : {};
    var hou_fuel = hou_config.hou_fuel ? String(hou_config.hou_fuel) : "";
    var hou_displacement = Number(hou_car.hou_displacement) || 0;
    var hou_parts = [];

    if (hou_fuel) {
      hou_parts.push(hou_fuel);
    }
    if (hou_displacement > 0) {
      hou_parts.push(hou_displacement.toFixed(1).replace(/\.0$/, "") + "L");
    }
    return hou_parts.length ? hou_parts.join(" · ") : "参数待完善";
  }

  function hou_render_cards(hou_list) {
    var hou_html = "";
    hou_list.forEach(function (hou_car) {
      var hou_title = window.hou_escape_html(hou_car.hou_brand) + " " + window.hou_escape_html(hou_car.hou_series);
      var hou_tags =
        '<span class="hou_tag hou_car_tag_type">' + window.hou_escape_html(hou_car.hou_car_type) + "</span>";
      if (hou_car.hou_is_hot) {
        hou_tags += '<span class="hou_tag hou_car_tag_hot">热门</span>';
      }
      hou_html +=
        '<a class="hou_card hou_car_card" href="car-detail.html?id=' +
        encodeURIComponent(hou_car.hou_id) +
        '">' +
        '  <div class="hou_car_card_cover">' +
        '    <img src="' +
        window.hou_escape_html(window.hou_asset(hou_car.hou_cover)) +
        '" alt="' +
        hou_title +
        '" loading="lazy">' +
        '    <div class="hou_car_card_tags">' +
        hou_tags +
        "</div>" +
        "  </div>" +
        '  <div class="hou_car_card_body">' +
        '    <p class="hou_car_card_brand">' +
        window.hou_escape_html(hou_car.hou_brand) +
        "</p>" +
        '    <h3 class="hou_car_card_title">' +
        window.hou_escape_html(hou_car.hou_series) +
        "</h3>" +
        '    <div class="hou_car_card_price">' +
        window.hou_escape_html(window.hou_format_price(hou_car.hou_price)) +
        "</div>" +
        '    <p class="hou_car_card_meta">' +
        window.hou_escape_html(hou_get_config_value(hou_car)) +
        "</p>" +
        "  </div>" +
        "</a>";
    });
    hou_dom.grid.innerHTML = hou_html;
  }

  function hou_render_pagination(hou_total) {
    var hou_total_pages = Math.max(1, Math.ceil(hou_total / HOU_PAGE_SIZE));
    var hou_page = Math.min(hou_state.hou_page, hou_total_pages);
    var hou_html =
      '<button type="button" class="hou_page_btn" data-page="' +
      (hou_page - 1) +
      '"' +
      (hou_page <= 1 ? " disabled" : "") +
      ">上一页</button>";

    for (var hou_index = 1; hou_index <= hou_total_pages; hou_index += 1) {
      hou_html +=
        '<button type="button" class="hou_page_btn' +
        (hou_index === hou_page ? " hou_active" : "") +
        '" data-page="' +
        hou_index +
        '">' +
        hou_index +
        "</button>";
    }

    hou_html +=
      '<button type="button" class="hou_page_btn" data-page="' +
      (hou_page + 1) +
      '"' +
      (hou_page >= hou_total_pages ? " disabled" : "") +
      ">下一页</button>" +
      '<span class="hou_page_info">第 ' +
      hou_page +
      " / " +
      hou_total_pages +
      " 页 · 共 " +
      hou_total +
      " 条</span>";
    hou_dom.pagination.innerHTML = hou_html;
  }

  function hou_set_loading(hou_is_loading) {
    hou_dom.loading.classList.toggle("hou_hidden", !hou_is_loading);
  }

  function hou_load() {
    var hou_params = hou_get_params();
    var hou_query = hou_build_query(hou_params);

    hou_set_loading(true);
    hou_dom.empty.classList.add("hou_hidden");
    hou_dom.grid.innerHTML = "";
    hou_dom.pagination.innerHTML = "";

    if (!hou_query) {
      hou_set_loading(false);
      hou_dom.empty.textContent = "数据服务初始化失败，请刷新页面重试。";
      hou_dom.empty.classList.remove("hou_hidden");
      window.hou_log_error("车型列表查询失败：Supabase 客户端未初始化", null);
      return;
    }

    window.hou_log("车型列表查询参数", {
      hou_kw: hou_params.hou_kw,
      hou_type: hou_params.hou_type,
      hou_price: hou_params.hou_price,
      hou_sort: hou_params.hou_sort,
      hou_page: hou_state.hou_page
    });

    hou_query
      .then(function (hou_result) {
        hou_set_loading(false);
        if (hou_result.error) {
          window.hou_log_error("车型列表查询失败", hou_result.error);
          hou_dom.empty.textContent = "车型加载失败，请稍后重试。";
          hou_dom.empty.classList.remove("hou_hidden");
          return;
        }

        var hou_list = hou_result.data || [];
        var hou_total = typeof hou_result.count === "number" ? hou_result.count : hou_list.length;
        window.hou_log("车型列表查询成功", { hou_total: hou_total, hou_list: hou_list });
        hou_dom.count.textContent = "共 " + hou_total + " 条车型";

        if (!hou_list.length) {
          hou_dom.empty.textContent = "没有找到符合条件的车型，换个条件试试吧。";
          hou_dom.empty.classList.remove("hou_hidden");
          return;
        }

        hou_render_cards(hou_list);
        hou_render_pagination(hou_total);
      })
      .catch(function (hou_error) {
        hou_set_loading(false);
        window.hou_log_error("车型列表请求异常", hou_error);
        hou_dom.empty.textContent = "车型加载失败，请检查网络后重试。";
        hou_dom.empty.classList.remove("hou_hidden");
      });
  }

  function hou_bind_events() {
    hou_dom.form.addEventListener("submit", function (hou_event) {
      hou_event.preventDefault();
      hou_state.hou_page = 1;
      var hou_kw = hou_dom.keyword.value.trim();
      if (hou_kw) {
        window.hou_add_search(hou_kw);
      }
      hou_load();
    });

    [hou_dom.type, hou_dom.price, hou_dom.sort].forEach(function (hou_select) {
      hou_select.addEventListener("change", function () {
        hou_state.hou_page = 1;
        hou_load();
      });
    });

    hou_dom.pagination.addEventListener("click", function (hou_event) {
      var hou_btn = hou_event.target.closest(".hou_page_btn");
      if (!hou_btn || hou_btn.disabled) {
        return;
      }
      var hou_page = Number(hou_btn.getAttribute("data-page"));
      if (!hou_page || hou_page === hou_state.hou_page) {
        return;
      }
      hou_state.hou_page = hou_page;
      hou_load();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  function hou_init() {
    var hou_search = new URLSearchParams(window.location.search);
    var hou_kw = hou_search.get("kw") || "";
    if (hou_kw) {
      hou_dom.keyword.value = hou_kw;
      window.hou_add_search(hou_kw);
    }
    hou_bind_events();
    hou_load();
  }

  hou_init();
})();
