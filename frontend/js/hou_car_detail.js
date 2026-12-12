/*
姓名：侯雅月 | 学号：24001010428
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
文件说明：车型详情页脚本（按 URL id 查询、阅读量自增、浏览历史、AI 口碑、相似车型推荐）
*/

(function () {
  "use strict";

  var HOU_CONFIG_LABELS = {
    hou_seats: "座位数",
    hou_fuel: "能源类型",
    hou_power: "最大功率",
    hou_range: "续航",
    hou_gearbox: "变速箱",
    hou_length: "车长",
    hou_highlight: "亮点"
  };

  var HOU_CONFIG_ORDER = [
    "hou_seats",
    "hou_fuel",
    "hou_power",
    "hou_range",
    "hou_gearbox",
    "hou_length",
    "hou_highlight"
  ];

  var hou_dom = {
    loading: document.getElementById("hou_detail_loading"),
    error: document.getElementById("hou_detail_error"),
    errorText: document.getElementById("hou_detail_error_text"),
    content: document.getElementById("hou_detail_content"),
    breadcrumbCurrent: document.getElementById("hou_breadcrumb_current"),
    cover: document.getElementById("hou_detail_cover"),
    hot: document.getElementById("hou_detail_hot"),
    title: document.getElementById("hou_detail_title"),
    price: document.getElementById("hou_detail_price"),
    tags: document.getElementById("hou_detail_tags"),
    meta: document.getElementById("hou_detail_meta"),
    config: document.getElementById("hou_detail_config"),
    aiComment: document.getElementById("hou_ai_comment"),
    recommendGrid: document.getElementById("hou_recommend_grid"),
    recommendLoading: document.getElementById("hou_recommend_loading"),
    recommendEmpty: document.getElementById("hou_recommend_empty")
  };

  function hou_show_error(hou_message) {
    hou_dom.loading.classList.add("hou_hidden");
    hou_dom.content.classList.add("hou_hidden");
    hou_dom.errorText.textContent = hou_message;
    hou_dom.error.classList.remove("hou_hidden");
  }

  function hou_format_config_value(hou_key, hou_value) {
    if (hou_value === null || typeof hou_value === "undefined" || hou_value === "") {
      return "--";
    }
    if (typeof hou_value === "object") {
      try {
        return JSON.stringify(hou_value);
      } catch (hou_error) {
        return String(hou_value);
      }
    }
    if (hou_key === "hou_seats") {
      return String(hou_value) + " 座";
    }
    return String(hou_value);
  }

  function hou_build_config_rows(hou_config) {
    var hou_data = hou_config && typeof hou_config === "object" ? hou_config : {};
    var hou_keys = [];

    HOU_CONFIG_ORDER.forEach(function (hou_key) {
      if (Object.prototype.hasOwnProperty.call(hou_data, hou_key)) {
        hou_keys.push(hou_key);
      }
    });
    Object.keys(hou_data).forEach(function (hou_key) {
      if (hou_keys.indexOf(hou_key) === -1) {
        hou_keys.push(hou_key);
      }
    });

    if (!hou_keys.length) {
      return '<tr><td class="hou_config_empty" colspan="4">暂无参数信息</td></tr>';
    }

    var hou_rows = "";
    for (var hou_index = 0; hou_index < hou_keys.length; hou_index += 2) {
      hou_rows += "<tr>";
      for (var hou_pair = hou_index; hou_pair < hou_index + 2 && hou_pair < hou_keys.length; hou_pair += 1) {
        var hou_key = hou_keys[hou_pair];
        var hou_label = HOU_CONFIG_LABELS[hou_key] || hou_key;
        hou_rows +=
          "<th>" +
          window.hou_escape_html(hou_label) +
          "</th><td>" +
          window.hou_escape_html(hou_format_config_value(hou_key, hou_data[hou_key])) +
          "</td>";
      }
      if (hou_index + 1 >= hou_keys.length) {
        hou_rows += "<th></th><td></td>";
      }
      hou_rows += "</tr>";
    }
    return hou_rows;
  }

  function hou_render_comment(hou_comment) {
    var hou_lines = String(hou_comment || "")
      .split(/\r?\n/)
      .map(function (hou_line) {
        return hou_line.trim();
      })
      .filter(function (hou_line) {
        return hou_line.length > 0;
      });

    if (!hou_lines.length) {
      hou_dom.aiComment.innerHTML = '<p class="hou_ai_comment_empty">暂无口碑，欢迎到后台生成</p>';
      return;
    }
    hou_dom.aiComment.innerHTML = hou_lines
      .map(function (hou_line) {
        return "<p>" + window.hou_escape_html(hou_line) + "</p>";
      })
      .join("");
  }

  function hou_update_view_count(hou_next) {
    var hou_view = document.getElementById("hou_detail_view_count");
    if (hou_view) {
      hou_view.textContent = String(hou_next);
    }
  }

  function hou_render_detail(hou_car) {
    var hou_config = hou_car.hou_config && typeof hou_car.hou_config === "object" ? hou_car.hou_config : {};
    var hou_title = String(hou_car.hou_brand || "") + " " + String(hou_car.hou_series || "");
    var hou_view_count = Number(hou_car.hou_view_count) || 0;
    var hou_create_time = String(hou_car.hou_create_time || "").slice(0, 10) || "--";
    var hou_displacement = Number(hou_car.hou_displacement) || 0;

    document.title = hou_title + " · 汽车之家";
    hou_dom.breadcrumbCurrent.textContent = hou_title;
    hou_dom.cover.src = window.hou_asset(hou_car.hou_cover);
    hou_dom.cover.alt = hou_title;
    hou_dom.title.textContent = hou_title;
    hou_dom.price.textContent = window.hou_format_price(hou_car.hou_price);
    hou_dom.hot.classList.toggle("hou_hidden", !hou_car.hou_is_hot);

    var hou_tags =
      '<span class="hou_tag">' + window.hou_escape_html(hou_car.hou_car_type) + "</span>";
    if (hou_car.hou_is_hot) {
      hou_tags += '<span class="hou_tag">热门</span>';
    }
    if (hou_displacement > 0) {
      hou_tags +=
        '<span class="hou_tag hou_tag_gray">排量 ' +
        window.hou_escape_html(hou_displacement.toFixed(1).replace(/\.0$/, "")) +
        "L</span>";
    } else if (hou_config.hou_fuel) {
      hou_tags +=
        '<span class="hou_tag hou_tag_gray">' + window.hou_escape_html(hou_config.hou_fuel) + "</span>";
    }
    hou_dom.tags.innerHTML = hou_tags;

    hou_dom.meta.innerHTML =
      '<span>浏览量 <strong id="hou_detail_view_count">' +
      hou_view_count +
      "</strong> 次</span><em>|</em><span>收录时间 " +
      window.hou_escape_html(hou_create_time) +
      "</span>";

    hou_dom.config.innerHTML = hou_build_config_rows(hou_config);
    hou_render_comment(hou_car.hou_ai_comment);
    hou_dom.loading.classList.add("hou_hidden");
    hou_dom.content.classList.remove("hou_hidden");
  }

  function hou_render_recommend(hou_list) {
    var hou_html = "";
    hou_list.forEach(function (hou_car) {
      var hou_title = window.hou_escape_html(hou_car.hou_brand) + " " + window.hou_escape_html(hou_car.hou_series);
      var hou_score = (Number(hou_car.hou_score) || 0) * 100;
      hou_html +=
        '<a class="hou_card hou_recommend_card" href="car-detail.html?id=' +
        encodeURIComponent(hou_car.hou_id) +
        '">' +
        '  <img class="hou_card_cover" src="' +
        window.hou_escape_html(window.hou_asset(hou_car.hou_cover)) +
        '" alt="' +
        hou_title +
        '" loading="lazy">' +
        '  <div class="hou_card_body">' +
        '    <h3 class="hou_card_title">' +
        hou_title +
        "</h3>" +
        '    <div class="hou_recommend_bottom">' +
        '      <span class="hou_price">' +
        window.hou_escape_html(window.hou_format_price(hou_car.hou_price)) +
        "</span>" +
        '      <span class="hou_recommend_score">相似度 ' +
        hou_score.toFixed(1) +
        "%</span>" +
        "    </div>" +
        "  </div>" +
        "</a>";
    });
    hou_dom.recommendGrid.innerHTML = hou_html;
  }

  function hou_load_recommend(hou_id) {
    hou_dom.recommendLoading.classList.remove("hou_hidden");
    hou_dom.recommendEmpty.classList.add("hou_hidden");
    hou_dom.recommendGrid.innerHTML = "";

    window
      .hou_call_function("hou-car-recommend", { hou_car_id: Number(hou_id) })
      .then(function (hou_result) {
        hou_dom.recommendLoading.classList.add("hou_hidden");
        if (!hou_result || hou_result.code !== 0 || !hou_result.data || !Array.isArray(hou_result.data.hou_list)) {
          console.error("[hou_car_detail] 推荐接口返回异常", hou_result);
          hou_dom.recommendEmpty.textContent = "推荐加载失败";
          hou_dom.recommendEmpty.classList.remove("hou_hidden");
          return;
        }

        var hou_list = hou_result.data.hou_list.slice(0, 4);
        console.log("[hou_car_detail] 相似车型推荐", hou_list);
        if (!hou_list.length) {
          hou_dom.recommendEmpty.textContent = "暂无相似车型";
          hou_dom.recommendEmpty.classList.remove("hou_hidden");
          return;
        }
        hou_render_recommend(hou_list);
      })
      .catch(function (hou_error) {
        hou_dom.recommendLoading.classList.add("hou_hidden");
        console.error("[hou_car_detail] 相似车型推荐加载失败", hou_error);
        hou_dom.recommendEmpty.textContent = "推荐加载失败";
        hou_dom.recommendEmpty.classList.remove("hou_hidden");
      });
  }

  function hou_load_detail(hou_id) {
    var hou_db = window.hou_get_client();
    if (!hou_db) {
      window.hou_log_error("车型详情查询失败：Supabase 客户端未初始化", null);
      hou_show_error("数据服务初始化失败，请刷新页面重试。");
      return;
    }

    hou_db
      .from("hou_car")
      .select("*")
      .eq("hou_id", hou_id)
      .single()
      .then(function (hou_result) {
        if (hou_result.error) {
          console.error("[hou_car_detail] 车型查询失败", hou_result.error);
          hou_show_error("未找到对应的车型，请返回列表重新选择。");
          return;
        }

        var hou_car = hou_result.data;
        console.log("[hou_car_detail] 车型查询成功", hou_car);
        hou_render_detail(hou_car);
        window.hou_add_history(hou_car);

        hou_db
          .rpc("hou_car_view", { p_id: Number(hou_id) })
          .then(function (hou_rpc_result) {
            if (hou_rpc_result.error) {
              console.error("[hou_car_detail] 阅读量自增失败", hou_rpc_result.error);
              return;
            }
            console.log("[hou_car_detail] 阅读量自增成功", hou_rpc_result.data);
            hou_update_view_count((Number(hou_car.hou_view_count) || 0) + 1);
          })
          .catch(function (hou_rpc_error) {
            console.error("[hou_car_detail] 阅读量自增请求异常", hou_rpc_error);
          });

        hou_load_recommend(hou_id);
      })
      .catch(function (hou_error) {
        console.error("[hou_car_detail] 车型详情请求异常", hou_error);
        hou_show_error("车型加载失败，请检查网络后重试。");
      });
  }

  function hou_init() {
    var hou_search = new URLSearchParams(window.location.search);
    var hou_raw_id = hou_search.get("id");
    var hou_id = Number(hou_raw_id);

    if (!hou_raw_id || !isFinite(hou_id) || hou_id <= 0 || Math.floor(hou_id) !== hou_id) {
      console.error("[hou_car_detail] 缺少或非法的车型 id", hou_raw_id);
      hou_show_error("缺少有效的车型 ID，请返回车型列表重新选择。");
      return;
    }
    hou_load_detail(hou_id);
  }

  hou_init();
})();
