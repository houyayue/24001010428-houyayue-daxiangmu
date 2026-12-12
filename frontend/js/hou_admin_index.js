/*
姓名：侯雅月 | 学号：24001010428
时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
文件说明：后台仪表盘脚本（统计卡片、ECharts 图表、热门车型）
*/

(function () {
  "use strict";

  var hou_charts = {};

  function hou_index_show_error(hou_message) {
    var hou_box = document.getElementById("hou_index_error");
    if (!hou_box) {
      return;
    }
    hou_box.textContent = hou_message;
    hou_box.classList.remove("hou_hidden");
  }

  function hou_index_hide_error() {
    var hou_box = document.getElementById("hou_index_error");
    if (hou_box) {
      hou_box.classList.add("hou_hidden");
    }
  }

  function hou_index_set_stat(hou_id, hou_value) {
    var hou_el = document.getElementById(hou_id);
    if (hou_el) {
      hou_el.textContent = Number(hou_value || 0).toLocaleString("zh-CN");
    }
  }

  function hou_index_chart(hou_id, hou_option) {
    var hou_el = document.getElementById(hou_id);
    if (!hou_el || !window.echarts) {
      return;
    }
    if (!hou_charts[hou_id]) {
      hou_charts[hou_id] = window.echarts.init(hou_el);
    }
    hou_charts[hou_id].setOption(hou_option, true);
  }

  function hou_index_pie_chart(hou_data) {
    hou_index_chart("hou_chart_car_type", {
      color: ["#e60012", "#ff6700", "#2f6fed", "#13a05a", "#8e44ad"],
      tooltip: { trigger: "item", formatter: "{b}：{c} 款（{d}%）" },
      legend: { bottom: 0, itemWidth: 12, itemHeight: 12, textStyle: { fontSize: 12, color: "#666" } },
      series: [
        {
          name: "车型类别",
          type: "pie",
          radius: ["42%", "66%"],
          center: ["50%", "45%"],
          itemStyle: { borderColor: "#fff", borderWidth: 2 },
          label: { formatter: "{b} {c}" },
          data: hou_data.car_type || []
        }
      ]
    });
  }

  function hou_index_last7_chart(hou_data) {
    var hou_labels = [];
    var hou_cars = [];
    var hou_articles = [];
    (hou_data.last7 || []).forEach(function (hou_item) {
      hou_labels.push(hou_item.label);
      hou_cars.push(Number(hou_item.car || 0));
      hou_articles.push(Number(hou_item.article || 0));
    });
    hou_index_chart("hou_chart_last7", {
      color: ["#e60012", "#2f6fed"],
      tooltip: { trigger: "axis" },
      legend: { top: 0, right: 0 },
      grid: { left: 44, right: 20, top: 42, bottom: 28 },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: hou_labels,
        axisLine: { lineStyle: { color: "#ddd" } },
        axisLabel: { color: "#999" }
      },
      yAxis: {
        type: "value",
        minInterval: 1,
        splitLine: { lineStyle: { color: "#f0f0f0" } },
        axisLabel: { color: "#999" }
      },
      series: [
        {
          name: "新增车型",
          type: "line",
          smooth: true,
          symbolSize: 6,
          areaStyle: { opacity: 0.08 },
          lineStyle: { width: 2 },
          data: hou_cars
        },
        {
          name: "新增资讯",
          type: "line",
          smooth: true,
          symbolSize: 6,
          lineStyle: { width: 2 },
          data: hou_articles
        }
      ]
    });
  }

  function hou_index_article_chart(hou_data) {
    var hou_names = [];
    var hou_values = [];
    (hou_data.article_category || []).forEach(function (hou_item) {
      hou_names.push(hou_item.name);
      hou_values.push(Number(hou_item.value || 0));
    });
    hou_index_chart("hou_chart_article_category", {
      color: ["#ff6700"],
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      grid: { left: 44, right: 24, top: 34, bottom: 30 },
      xAxis: {
        type: "category",
        data: hou_names,
        axisLine: { lineStyle: { color: "#ddd" } },
        axisLabel: { color: "#666" }
      },
      yAxis: {
        type: "value",
        minInterval: 1,
        splitLine: { lineStyle: { color: "#f0f0f0" } },
        axisLabel: { color: "#999" }
      },
      series: [
        {
          name: "资讯数量",
          type: "bar",
          barWidth: 38,
          itemStyle: { borderRadius: [4, 4, 0, 0] },
          label: { show: true, position: "top", color: "#666" },
          data: hou_values
        }
      ]
    });
  }

  function hou_index_render_hot(hou_list) {
    var hou_tbody = document.getElementById("hou_index_hot");
    if (!hou_tbody) {
      return;
    }
    if (!hou_list || !hou_list.length) {
      hou_tbody.innerHTML = '<tr><td colspan="5" class="hou_table_empty">暂无热门车型数据</td></tr>';
      return;
    }
    var hou_html = "";
    hou_list.forEach(function (hou_car, hou_index) {
      hou_html +=
        "<tr>" +
        '<td><span class="hou_admin_rank' +
        (hou_index === 0 ? " hou_admin_rank_top" : "") +
        '">' +
        (hou_index + 1) +
        "</span></td>" +
        "<td>" +
        hou_escape_html(hou_car.brand) +
        "</td>" +
        "<td>" +
        hou_escape_html(hou_car.series) +
        "</td>" +
        '<td class="hou_text_red">' +
        hou_format_price(hou_car.price) +
        "</td>" +
        '<td class="hou_admin_views">' +
        Number(hou_car.views || 0).toLocaleString("zh-CN") +
        "</td>" +
        "</tr>";
    });
    hou_tbody.innerHTML = hou_html;
  }

  function hou_index_render(hou_data) {
    hou_index_set_stat("hou_index_total_car", hou_data.total_car);
    hou_index_set_stat("hou_index_total_article", hou_data.total_article);
    hou_index_set_stat("hou_index_total_user", hou_data.total_user);
    hou_index_set_stat("hou_index_total_chat", hou_data.total_chat);
    hou_index_render_hot(hou_data.hot_car);
    if (!window.echarts) {
      console.error("[hou_admin_index] echarts.min.js 未加载，图表无法渲染");
      hou_index_show_error("图表库加载失败，请确认 js/echarts.min.js 存在后刷新页面");
      return;
    }
    hou_index_pie_chart(hou_data);
    hou_index_last7_chart(hou_data);
    hou_index_article_chart(hou_data);
  }

  function hou_index_load() {
    var hou_db = hou_get_client();
    if (!hou_db) {
      hou_index_show_error("Supabase 客户端初始化失败，请刷新页面重试");
      return;
    }
    hou_index_hide_error();
    hou_db
      .rpc("hou_stat_overview")
      .then(function (hou_res) {
        if (hou_res.error) {
          throw hou_res.error;
        }
        console.log("[hou_admin_index] 仪表盘统计数据", hou_res.data);
        hou_index_render(hou_res.data || {});
      })
      .catch(function (hou_error) {
        console.error("[hou_admin_index] 加载仪表盘统计数据失败", hou_error);
        hou_index_show_error("统计数据加载失败：" + ((hou_error && hou_error.message) || "请稍后重试"));
      });
  }

  function hou_admin_init() {
    var hou_refresh = document.getElementById("hou_index_refresh");
    if (hou_refresh) {
      hou_refresh.addEventListener("click", function () {
        hou_refresh.disabled = true;
        hou_index_load();
        setTimeout(function () {
          hou_refresh.disabled = false;
        }, 600);
      });
    }
    window.addEventListener("resize", function () {
      Object.keys(hou_charts).forEach(function (hou_key) {
        hou_charts[hou_key].resize();
      });
    });
    hou_index_load();
  }

  window.hou_admin_init = hou_admin_init;

  hou_admin_guard()
    .then(function () {
      hou_admin_sidebar("index");
      hou_admin_page_info();
      hou_admin_init();
    })
    .catch(function () {});
})();
