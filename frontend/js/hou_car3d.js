/*
姓名：侯雅月 | 学号：24001010428
时间：2026-12-12 | 大模型：DeepSeek-V4.1-Flash
文件说明：3D 展车台参数化建模脚本
  · 车身按「侧视轮廓」放样：上沿取机盖 / A 柱 / 车顶弧线 / 快背 / 尾箱，下沿取底裙与前后轮拱开口
  · 截面宽度随高度收窄（座舱区收得更多），形成标准三厢轿车的侧倾车窗面，表面连续、无鼓包
  · 独立部件：车身、前/后挡风玻璃、6 块侧窗、四个车轮（胎体+轮毂+刹车盘）、车灯、后视镜、门把手
  · 交互：鼠标拖拽 360° 旋转、上下拖动调整视角高度、滚轮缩放、空闲自动旋转
  · 切换车型只替换模型对象，展台、灯光、控制器与星空背景全部复用
*/

(function () {
  "use strict";

  /* ============ 车型配置表 ============ */

  /*
   * 通用参数结构：新增车型只需复制一份配置，改尺寸与轮廓控制点即可
   * hou_ready      ：是否已完成参数化建模；false 时下拉框置灰，避免用通用模型冒充
   * hou_size       ：官方尺寸（米），按 1:1 建模
   * hou_beltline   ：腰线（机盖 / 尾箱 / 车窗下沿）控制点 [z, y]
   * hou_roof       ：车顶弧线控制点 [z, y]
   * hou_width      ：车宽控制点 [z, 车宽]
   * hou_body       ：下车身参数（底裙高度、轮拱半径）
   * hou_green      ：座舱区间（z_front / z_rear），决定车顶弧线与侧倾收窄范围
   * hou_windows    ：车窗区间（前门 / 后门 / 后侧窗 / 前挡风 / 后挡风）
   * z 轴沿车长方向（+z 为车头），y 轴为离地高度
   * 数据来源：特斯拉中国官网 / 汽车之家 / 中关村在线参数页（4720×1848×1442，轴距 2875，轮距 1584）
   */
  var HOU_CAR3D_MODELS = [
    {
      hou_key: "tesla_model3",
      hou_name: "特斯拉 Model 3 焕新版",
      hou_price: "23.55 万起",
      hou_range: "续航 606 km",
      hou_energy: "纯电",
      hou_ready: true,
      hou_paint: 0xdfe3e8,
      hou_size: { hou_l: 4.72, hou_w: 1.848, hou_h: 1.442, hou_wheelbase: 2.875, hou_track: 1.584, hou_ground: 0.138 },
      hou_beltline: [
        [-2.36, 0.955], [-2.20, 1.005], [-1.95, 1.032], [-1.65, 1.046], [-1.30, 1.045],
        [-0.90, 1.035], [-0.40, 1.020], [0.10, 1.005], [0.55, 0.988], [0.90, 0.966],
        [1.20, 0.938], [1.50, 0.900], [1.80, 0.856], [2.05, 0.802], [2.22, 0.742], [2.36, 0.680]
      ],
      hou_roof: [
        [-1.88, 1.075], [-1.68, 1.140], [-1.45, 1.235], [-1.20, 1.325], [-0.95, 1.395],
        [-0.70, 1.432], [-0.45, 1.442], [-0.20, 1.437], [0.05, 1.405], [0.28, 1.340],
        [0.50, 1.230], [0.72, 1.090], [0.88, 0.985], [0.95, 0.958]
      ],
      hou_width: [
        [-2.36, 1.180], [-2.26, 1.400], [-2.14, 1.600], [-2.00, 1.730], [-1.85, 1.800],
        [-1.70, 1.832], [-1.45, 1.846], [-1.00, 1.840], [-0.40, 1.826], [0.20, 1.822],
        [0.80, 1.828], [1.20, 1.843], [1.45, 1.848], [1.70, 1.838], [1.95, 1.792],
        [2.15, 1.706], [2.28, 1.575], [2.36, 1.340]
      ],
      hou_body: { hou_rocker: 0.28, hou_arch_radius: 0.44 },
      hou_green: { hou_z_front: 0.95, hou_z_rear: -1.88, hou_tumble: 0.30, hou_tumble_outer: 0.06 },
      hou_windows: {
        hou_front: [0.74, 0.02],
        hou_rear: [-0.06, -0.70],
        hou_quarter: [-0.80, -1.08],
        hou_windshield: [0.90, 0.30],
        hou_backlight: [-0.90, -1.74]
      }
    },
    { hou_key: "byd_han", hou_name: "比亚迪 汉EV 2025款（模型待制作）", hou_ready: false },
    { hou_key: "xiaomi_su7", hou_name: "小米 SU7（模型待制作）", hou_ready: false },
    { hou_key: "li_l7", hou_name: "理想 L7（模型待制作）", hou_ready: false }
  ];

  /*
   * 车身截面轮廓（单位化）：[横向 u, 纵向 v]
   * v=1 平顶，v≈0.85 肩线，v=0 底裙；u=1 为车身最宽处
   * 该表按顺时针方向列出，建模时反向遍历，保证三角面法线朝外
   */
  var HOU_SECTION = [
    [-0.80, 1.00], [-0.30, 1.00], [0.30, 1.00], [0.80, 1.00],
    [0.90, 0.96], [0.97, 0.90], [1.00, 0.82], [1.00, 0.70], [0.995, 0.56],
    [0.98, 0.42], [0.95, 0.28], [0.90, 0.15], [0.82, 0.06],
    [0.68, 0.00], [0.24, 0.00], [-0.24, 0.00], [-0.68, 0.00],
    [-0.82, 0.06], [-0.90, 0.15], [-0.95, 0.28], [-0.98, 0.42], [-0.995, 0.56],
    [-1.00, 0.70], [-1.00, 0.82], [-0.97, 0.90], [-0.90, 0.96]
  ];

  // 右侧半截面的 u(v) 插值表，用于把车窗、灯组贴到车身表面
  var HOU_SECTION_RIGHT = [
    [0.00, 0.68], [0.06, 0.82], [0.15, 0.90], [0.28, 0.95], [0.42, 0.98],
    [0.56, 0.995], [0.70, 1.00], [0.82, 1.00], [0.90, 0.97], [0.96, 0.90], [1.00, 0.80]
  ];

  var HOU_SEGMENT_COUNT = HOU_SECTION.length;
  var HOU_WHEEL_RADIUS = 0.335;
  var HOU_WHEEL_WIDTH = 0.24;

  /* ============ 页面元素 ============ */

  var hou_stage = document.getElementById("hou_car3d_stage");
  var hou_canvas = document.getElementById("hou_car3d_canvas");
  var hou_select = document.getElementById("hou_car3d_select");
  var hou_reset = document.getElementById("hou_car3d_reset");
  var hou_loading = document.getElementById("hou_car3d_loading");
  var hou_loading_text = document.getElementById("hou_car3d_loading_text");
  var hou_error = document.getElementById("hou_car3d_error");
  var hou_info_name = document.getElementById("hou_car3d_info_name");
  var hou_info_price = document.getElementById("hou_car3d_info_price");
  var hou_info_range = document.getElementById("hou_car3d_info_range");
  var hou_info_energy = document.getElementById("hou_car3d_info_energy");
  var hou_info_size = document.getElementById("hou_car3d_info_size");
  var hou_info_mode = document.getElementById("hou_car3d_info_mode");

  var hou_state = {
    hou_renderer: null,
    hou_scene: null,
    hou_camera: null,
    hou_car: null,
    hou_particles: null,
    hou_clock: null,
    hou_target_rotation: 0,
    hou_dragging: false,
    hou_prev_x: 0,
    hou_prev_y: 0,
    hou_cam_phi: 0.30,
    hou_cam_dist: 7.2,
    hou_cam_target: null
  };

  function hou_log(hou_tag, hou_data) {
    console.log("[hou-3d] " + hou_tag, hou_data);
  }

  function hou_log_error(hou_tag, hou_data) {
    console.error("[hou-3d] " + hou_tag, hou_data);
  }

  function hou_show_error(hou_message) {
    if (!hou_error) {
      return;
    }
    hou_error.textContent = hou_message;
    hou_error.classList.remove("hou_hidden");
    hou_loading.classList.add("hou_hidden");
    hou_log_error("建模失败", hou_message);
  }

  function hou_hide_error() {
    if (hou_error) {
      hou_error.classList.add("hou_hidden");
      hou_error.textContent = "";
    }
  }

  function hou_show_loading(hou_text) {
    hou_loading_text.textContent = hou_text;
    hou_loading.classList.remove("hou_hidden");
  }

  function hou_hide_loading() {
    hou_loading.classList.add("hou_hidden");
  }

  function hou_find_model(hou_key) {
    for (var hou_i = 0; hou_i < HOU_CAR3D_MODELS.length; hou_i += 1) {
      if (HOU_CAR3D_MODELS[hou_i].hou_key === hou_key) {
        return HOU_CAR3D_MODELS[hou_i];
      }
    }
    return null;
  }

  function hou_clamp(hou_value, hou_min, hou_max) {
    return Math.min(hou_max, Math.max(hou_min, hou_value));
  }

  /* ============ 轮廓插值 ============ */

  // 按 z 在控制点之间做 Catmull-Rom 平滑插值，避免余弦插值在控制点处形成鼓包
  function hou_profile_value(hou_points, hou_z) {
    var hou_len = hou_points.length;
    if (hou_len === 1) {
      return hou_points[0][1];
    }
    if (hou_z <= hou_points[0][0]) {
      return hou_points[0][1];
    }
    if (hou_z >= hou_points[hou_len - 1][0]) {
      return hou_points[hou_len - 1][1];
    }
    for (var hou_i = 0; hou_i < hou_len - 1; hou_i += 1) {
      var hou_z0 = hou_points[hou_i][0];
      var hou_z1 = hou_points[hou_i + 1][0];
      if (hou_z >= hou_z0 && hou_z <= hou_z1) {
        var hou_t = (hou_z - hou_z0) / (hou_z1 - hou_z0 || 1);
        var hou_p0 = hou_points[Math.max(hou_i - 1, 0)][1];
        var hou_p1 = hou_points[hou_i][1];
        var hou_p2 = hou_points[hou_i + 1][1];
        var hou_p3 = hou_points[Math.min(hou_i + 2, hou_len - 1)][1];
        var hou_t2 = hou_t * hou_t;
        var hou_t3 = hou_t2 * hou_t;
        return 0.5 * (
          2 * hou_p1 +
          (-hou_p0 + hou_p2) * hou_t +
          (2 * hou_p0 - 5 * hou_p1 + 4 * hou_p2 - hou_p3) * hou_t2 +
          (-hou_p0 + 3 * hou_p1 - 3 * hou_p2 + hou_p3) * hou_t3
        );
      }
    }
    return hou_points[hou_len - 1][1];
  }

  function hou_sort_points(hou_points) {
    return hou_points.slice().sort(function (hou_a, hou_b) {
      return hou_a[0] - hou_b[0];
    });
  }

  // 侧视轮廓上沿：座舱区间取车顶弧线，其余取腰线
  function hou_car_top(hou_profile, hou_z) {
    var hou_belt = hou_profile_value(hou_profile.belt, hou_z);
    if (hou_z < hou_profile.green_rear || hou_z > hou_profile.green_front) {
      return hou_belt;
    }
    return Math.max(hou_belt, hou_profile_value(hou_profile.roof, hou_z));
  }

  // 侧视轮廓下沿：底裙 + 前后轮拱开口
  function hou_car_bottom(hou_profile, hou_z) {
    var hou_rocker = hou_profile.body.hou_rocker;
    var hou_base = hou_rocker + Math.max(0, Math.abs(hou_z) - 2.10) * 0.52;
    var hou_radius = hou_profile.body.hou_arch_radius;
    var hou_dz = Math.min(Math.abs(hou_z - hou_profile.axle), Math.abs(hou_z + hou_profile.axle));
    var hou_arch = 0;
    if (hou_dz < hou_radius) {
      hou_arch = hou_rocker + Math.sqrt(hou_radius * hou_radius - hou_dz * hou_dz);
    }
    return Math.max(hou_base, hou_arch);
  }

  // 侧倾系数：座舱区间收得多，机盖 / 尾箱收得少，中间平滑过渡
  function hou_tumble(hou_profile, hou_z) {
    var hou_outer = hou_profile.green.hou_tumble_outer;
    var hou_inner = hou_profile.green.hou_tumble;
    var hou_front = hou_profile.green_front;
    var hou_rear = hou_profile.green_rear;
    var hou_band = 0.35;
    if (hou_z >= hou_front + hou_band || hou_z <= hou_rear - hou_band) {
      return hou_outer;
    }
    var hou_t;
    if (hou_z <= hou_front - hou_band && hou_z >= hou_rear + hou_band) {
      hou_t = 1;
    } else if (hou_z > hou_front - hou_band) {
      hou_t = (hou_front + hou_band - hou_z) / (2 * hou_band);
    } else {
      hou_t = (hou_z - (hou_rear - hou_band)) / (2 * hou_band);
    }
    return hou_outer + (hou_inner - hou_outer) * hou_clamp(hou_t, 0, 1);
  }

  function hou_section_u(hou_v) {
    var hou_vv = hou_clamp(hou_v, 0, 1);
    for (var hou_i = 0; hou_i < HOU_SECTION_RIGHT.length - 1; hou_i += 1) {
      var hou_a = HOU_SECTION_RIGHT[hou_i];
      var hou_b = HOU_SECTION_RIGHT[hou_i + 1];
      if (hou_vv >= hou_a[0] && hou_vv <= hou_b[0]) {
        var hou_t = (hou_vv - hou_a[0]) / (hou_b[0] - hou_a[0] || 1);
        return hou_a[1] + (hou_b[1] - hou_a[1]) * hou_t;
      }
    }
    return HOU_SECTION_RIGHT[HOU_SECTION_RIGHT.length - 1][1];
  }

  // 求某高度处车身侧表面的横向坐标
  function hou_surface_x(hou_profile, hou_z, hou_y, hou_sign) {
    var hou_y0 = hou_car_bottom(hou_profile, hou_z);
    var hou_y1 = hou_car_top(hou_profile, hou_z);
    var hou_v = hou_clamp((hou_y - hou_y0) / Math.max(hou_y1 - hou_y0, 0.001), 0, 1);
    var hou_hw = hou_profile_value(hou_profile.width, hou_z) / 2;
    var hou_shrink = 1 - hou_tumble(hou_profile, hou_z) * Math.pow(hou_clamp((hou_v - 0.55) / 0.45, 0, 1), 2);
    return hou_sign * hou_section_u(hou_v) * hou_hw * hou_shrink;
  }

  /* ============ 放样工具 ============ */

  // 生成一个截面环（逆时针，法线朝外）
  function hou_make_ring(hou_profile, hou_z, hou_hw, hou_y0, hou_y1) {
    var hou_ring = [];
    var hou_tumble = hou_tumble_value(hou_profile, hou_z);
    for (var hou_i = HOU_SEGMENT_COUNT - 1; hou_i >= 0; hou_i -= 1) {
      var hou_u = HOU_SECTION[hou_i][0];
      var hou_v = HOU_SECTION[hou_i][1];
      var hou_shrink = 1 - hou_tumble * Math.pow(hou_clamp((hou_v - 0.55) / 0.45, 0, 1), 2);
      hou_ring.push(new THREE.Vector3(
        hou_u * hou_hw * hou_shrink,
        hou_y0 + hou_v * (hou_y1 - hou_y0),
        hou_z
      ));
    }
    return hou_ring;
  }

  function hou_tumble_value(hou_profile, hou_z) {
    return hou_tumble(hou_profile, hou_z);
  }

  // 把一串截面环缝合为封闭曲面（含首尾端盖）
  function hou_build_loft(hou_rings) {
    var hou_ring_count = hou_rings.length;
    var hou_positions = [];
    var hou_indices = [];
    var hou_i;
    var hou_j;

    for (hou_i = 0; hou_i < hou_ring_count; hou_i += 1) {
      for (hou_j = 0; hou_j < HOU_SEGMENT_COUNT; hou_j += 1) {
        var hou_p = hou_rings[hou_i][hou_j];
        hou_positions.push(hou_p.x, hou_p.y, hou_p.z);
      }
    }

    for (hou_i = 0; hou_i < hou_ring_count - 1; hou_i += 1) {
      for (hou_j = 0; hou_j < HOU_SEGMENT_COUNT; hou_j += 1) {
        var hou_next = (hou_j + 1) % HOU_SEGMENT_COUNT;
        var hou_a = hou_i * HOU_SEGMENT_COUNT + hou_j;
        var hou_b = hou_i * HOU_SEGMENT_COUNT + hou_next;
        var hou_c = (hou_i + 1) * HOU_SEGMENT_COUNT + hou_j;
        var hou_d = (hou_i + 1) * HOU_SEGMENT_COUNT + hou_next;
        hou_indices.push(hou_a, hou_b, hou_c);
        hou_indices.push(hou_b, hou_d, hou_c);
      }
    }

    // 车尾端盖（法线朝 -z）
    var hou_rear_center = new THREE.Vector3();
    for (hou_j = 0; hou_j < HOU_SEGMENT_COUNT; hou_j += 1) {
      hou_rear_center.add(hou_rings[0][hou_j]);
    }
    hou_rear_center.multiplyScalar(1 / HOU_SEGMENT_COUNT);
    var hou_rear_index = hou_positions.length / 3;
    hou_positions.push(hou_rear_center.x, hou_rear_center.y, hou_rear_center.z);
    for (hou_j = 0; hou_j < HOU_SEGMENT_COUNT; hou_j += 1) {
      hou_indices.push(hou_rear_index, (hou_j + 1) % HOU_SEGMENT_COUNT, hou_j);
    }

    // 车头端盖（法线朝 +z）
    var hou_front_center = new THREE.Vector3();
    for (hou_j = 0; hou_j < HOU_SEGMENT_COUNT; hou_j += 1) {
      hou_front_center.add(hou_rings[hou_ring_count - 1][hou_j]);
    }
    hou_front_center.multiplyScalar(1 / HOU_SEGMENT_COUNT);
    var hou_front_index = hou_positions.length / 3;
    hou_positions.push(hou_front_center.x, hou_front_center.y, hou_front_center.z);
    var hou_base = (hou_ring_count - 1) * HOU_SEGMENT_COUNT;
    for (hou_j = 0; hou_j < HOU_SEGMENT_COUNT; hou_j += 1) {
      hou_indices.push(hou_front_index, hou_base + hou_j, hou_base + ((hou_j + 1) % HOU_SEGMENT_COUNT));
    }

    var hou_geo = new THREE.BufferGeometry();
    hou_geo.setAttribute("position", new THREE.Float32BufferAttribute(hou_positions, 3));
    hou_geo.setIndex(hou_indices);
    hou_geo.computeVertexNormals();
    return hou_geo;
  }

  // 侧窗：沿 z 分格贴合车身侧面，纵向再分四段，保证玻璃跟着车身曲面走
  function hou_build_side_glass(hou_profile, hou_z_start, hou_z_end, hou_sign) {
    var hou_stations = 16;
    var hou_rows = 4;
    var hou_positions = [];
    var hou_indices = [];
    for (var hou_i = 0; hou_i <= hou_stations; hou_i += 1) {
      var hou_z = hou_z_start + (hou_z_end - hou_z_start) * (hou_i / hou_stations);
      var hou_y_bottom = hou_profile_value(hou_profile.belt, hou_z) + 0.024;
      var hou_y_top = Math.max(hou_profile_value(hou_profile.roof, hou_z) - 0.085, hou_y_bottom + 0.012);
      for (var hou_r = 0; hou_r < hou_rows; hou_r += 1) {
        var hou_y = hou_y_bottom + (hou_y_top - hou_y_bottom) * (hou_r / (hou_rows - 1));
        hou_positions.push(hou_surface_x(hou_profile, hou_z, hou_y, hou_sign) + hou_sign * 0.012, hou_y, hou_z);
      }
      if (hou_i < hou_stations) {
        for (var hou_row = 0; hou_row < hou_rows - 1; hou_row += 1) {
          var hou_a = hou_i * hou_rows + hou_row;
          var hou_b = (hou_i + 1) * hou_rows + hou_row;
          var hou_c = hou_a + 1;
          var hou_d = hou_b + 1;
          hou_indices.push(hou_a, hou_b, hou_c);
          hou_indices.push(hou_b, hou_d, hou_c);
        }
      }
    }
    var hou_geo = new THREE.BufferGeometry();
    hou_geo.setAttribute("position", new THREE.Float32BufferAttribute(hou_positions, 3));
    hou_geo.setIndex(hou_indices);
    hou_geo.computeVertexNormals();
    return hou_geo;
  }

  // 前 / 后挡风玻璃：沿车顶弧线铺设，左右留出 A / C 柱
  function hou_build_top_glass(hou_profile, hou_z_start, hou_z_end) {
    var hou_stations = 20;
    var hou_positions = [];
    var hou_indices = [];
    for (var hou_i = 0; hou_i <= hou_stations; hou_i += 1) {
      var hou_z = hou_z_start + (hou_z_end - hou_z_start) * (hou_i / hou_stations);
      var hou_v = 1;
      var hou_hw = hou_profile_value(hou_profile.width, hou_z) / 2;
      var hou_shrink = 1 - hou_tumble(hou_profile, hou_z);
      var hou_half = hou_section_u(hou_v) * hou_hw * hou_shrink * 0.86;
      var hou_y = hou_car_top(hou_profile, hou_z) + 0.008;
      hou_positions.push(-hou_half, hou_y, hou_z);
      hou_positions.push(hou_half, hou_y, hou_z);
      if (hou_i < hou_stations) {
        var hou_a = hou_i * 2;
        hou_indices.push(hou_a, hou_a + 1, hou_a + 2);
        hou_indices.push(hou_a + 1, hou_a + 3, hou_a + 2);
      }
    }
    var hou_geo = new THREE.BufferGeometry();
    hou_geo.setAttribute("position", new THREE.Float32BufferAttribute(hou_positions, 3));
    hou_geo.setIndex(hou_indices);
    hou_geo.computeVertexNormals();
    return hou_geo;
  }

  function hou_build_profile(hou_model) {
    return {
      size: hou_model.hou_size,
      body: hou_model.hou_body,
      green: hou_model.hou_green,
      belt: hou_model.hou_beltline_s,
      roof: hou_model.hou_roof_s,
      width: hou_model.hou_width_s,
      green_front: hou_model.hou_green.hou_z_front,
      green_rear: hou_model.hou_green.hou_z_rear,
      axle: hou_model.hou_size.hou_wheelbase / 2
    };
  }

  /* ============ 车身建模 ============ */

  function hou_build_body(hou_model) {
    var hou_profile = hou_build_profile(hou_model);
    var hou_group = new THREE.Group();
    var hou_paint = new THREE.MeshPhysicalMaterial({
      color: hou_model.hou_paint,
      metalness: 0.3,
      roughness: 0.33,
      clearcoat: 0.8,
      clearcoatRoughness: 0.12
    });
    var hou_glass = new THREE.MeshPhysicalMaterial({
      color: 0x0d161f,
      metalness: 0.2,
      roughness: 0.08,
      transparent: true,
      opacity: 0.92,
      clearcoat: 1.0,
      side: THREE.DoubleSide
    });
    var hou_dark = new THREE.MeshStandardMaterial({ color: 0x14161a, metalness: 0.4, roughness: 0.7 });
    var hou_chrome = new THREE.MeshStandardMaterial({ color: 0xb9c0c9, metalness: 0.9, roughness: 0.25 });
    var hou_z;

    // —— 车身主体放样 ——
    var hou_rings = [];
    for (hou_z = -2.36; hou_z <= 2.3601; hou_z += 0.016) {
      var hou_hw = hou_profile_value(hou_profile.width, hou_z) / 2;
      var hou_y0 = hou_car_bottom(hou_profile, hou_z);
      var hou_y1 = hou_car_top(hou_profile, hou_z);
      hou_rings.push(hou_make_ring(hou_profile, hou_z, hou_hw, hou_y0, Math.max(hou_y1, hou_y0 + 0.02)));
    }
    hou_group.add(new THREE.Mesh(hou_build_loft(hou_rings), hou_paint));

    // —— 挡风玻璃 ——
    var hou_win = hou_model.hou_windows;
    hou_group.add(new THREE.Mesh(hou_build_top_glass(hou_profile, hou_win.hou_windshield[0], hou_win.hou_windshield[1]), hou_glass));
    hou_group.add(new THREE.Mesh(hou_build_top_glass(hou_profile, hou_win.hou_backlight[0], hou_win.hou_backlight[1]), hou_glass));

    // —— 侧窗 ——
    for (var hou_sign = -1; hou_sign <= 1; hou_sign += 2) {
      hou_group.add(new THREE.Mesh(hou_build_side_glass(hou_profile, hou_win.hou_front[0], hou_win.hou_front[1], hou_sign), hou_glass));
      hou_group.add(new THREE.Mesh(hou_build_side_glass(hou_profile, hou_win.hou_rear[0], hou_win.hou_rear[1], hou_sign), hou_glass));
      hou_group.add(new THREE.Mesh(hou_build_side_glass(hou_profile, hou_win.hou_quarter[0], hou_win.hou_quarter[1], hou_sign), hou_glass));
    }

    // —— 底盘护板：遮住轮拱通道，不外露 ——
    var hou_under = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 3.2), hou_dark);
    hou_under.position.set(0, hou_model.hou_body.hou_rocker + 0.02, 0);
    hou_group.add(hou_under);

    // —— 车灯：贴合车头 / 车尾立面 ——
    var hou_head_material = new THREE.MeshStandardMaterial({
      color: 0xeef5ff, emissive: 0xa8c8ff, emissiveIntensity: 1.0, metalness: 0.4, roughness: 0.25
    });
    var hou_tail_material = new THREE.MeshStandardMaterial({
      color: 0x7d0c12, emissive: 0xd51b26, emissiveIntensity: 0.9, roughness: 0.4
    });
    for (var hou_s = -1; hou_s <= 1; hou_s += 2) {
      var hou_head = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.048, 0.022), hou_head_material);
      hou_head.position.set(hou_s * 0.40, 0.585, 2.362);
      hou_head.rotation.z = hou_s * 0.03;
      hou_group.add(hou_head);

      var hou_tail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.022), hou_tail_material);
      hou_tail.position.set(hou_s * 0.40, 0.820, -2.362);
      hou_group.add(hou_tail);
    }

    // —— 后视镜与门把手 ——
    for (var hou_m = -1; hou_m <= 1; hou_m += 2) {
      var hou_mirror = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.065, 0.145), hou_paint);
      hou_mirror.position.set(hou_m * 0.875, 1.005, 0.70);
      hou_group.add(hou_mirror);

      var hou_arm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.02, 0.038), hou_dark);
      hou_arm.position.set(hou_m * 0.832, 0.992, 0.72);
      hou_group.add(hou_arm);

      var hou_handle_1 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.026, 0.14), hou_chrome);
      hou_handle_1.position.set(
        hou_surface_x(hou_profile, 0.36, 0.90, hou_m) + hou_m * 0.004, 0.90, 0.36
      );
      hou_group.add(hou_handle_1);

      var hou_handle_2 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.026, 0.14), hou_chrome);
      hou_handle_2.position.set(
        hou_surface_x(hou_profile, -0.55, 0.905, hou_m) + hou_m * 0.004, 0.905, -0.55
      );
      hou_group.add(hou_handle_2);
    }

    // —— 四个车轮 ——
    var hou_tire_material = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, metalness: 0.15, roughness: 0.92 });
    var hou_rim_material = new THREE.MeshStandardMaterial({ color: 0xa8b0ba, metalness: 0.9, roughness: 0.26 });
    var hou_disc_material = new THREE.MeshStandardMaterial({ color: 0x8d949d, metalness: 0.85, roughness: 0.35 });
    var hou_track_x = hou_model.hou_size.hou_track / 2 - 0.012;
    for (var hou_wx = -1; hou_wx <= 1; hou_wx += 2) {
      for (var hou_wz = -1; hou_wz <= 1; hou_wz += 2) {
        var hou_wheel = new THREE.Group();
        hou_wheel.position.set(hou_wx * hou_track_x, HOU_WHEEL_RADIUS, hou_wz * hou_profile.axle);

        var hou_tire = new THREE.Mesh(
          new THREE.CylinderGeometry(HOU_WHEEL_RADIUS, HOU_WHEEL_RADIUS, HOU_WHEEL_WIDTH, 36),
          hou_tire_material
        );
        hou_tire.rotation.z = Math.PI / 2;
        hou_wheel.add(hou_tire);

        var hou_rim = new THREE.Mesh(new THREE.CylinderGeometry(0.226, 0.226, 0.20, 32), hou_rim_material);
        hou_rim.rotation.z = Math.PI / 2;
        hou_rim.position.x = hou_wx * 0.022;
        hou_wheel.add(hou_rim);

        var hou_disc = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.026, 24), hou_disc_material);
        hou_disc.rotation.z = Math.PI / 2;
        hou_disc.position.x = -hou_wx * 0.04;
        hou_wheel.add(hou_disc);

        for (var hou_spoke = 0; hou_spoke < 5; hou_spoke += 1) {
          var hou_bar = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.385, 0.042), hou_rim_material);
          hou_bar.rotation.x = (hou_spoke / 5) * Math.PI;
          hou_bar.position.x = hou_wx * 0.078;
          hou_wheel.add(hou_bar);
        }

        var hou_cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16), hou_dark);
        hou_cap.rotation.z = Math.PI / 2;
        hou_cap.position.x = hou_wx * 0.10;
        hou_wheel.add(hou_cap);

        hou_group.add(hou_wheel);
      }
    }

    // —— 地面投影 ——
    var hou_shadow = new THREE.Mesh(
      new THREE.CircleGeometry(2.4, 48),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false })
    );
    hou_shadow.rotation.x = -Math.PI / 2;
    hou_shadow.position.y = 0.006;
    hou_shadow.scale.set(0.56, 1.0, 1);
    hou_group.add(hou_shadow);

    hou_group.position.y = 0.235;
    return hou_group;
  }

  /* ============ 场景 ============ */

  function hou_create_glow_texture() {
    var hou_size = 256;
    var hou_cv = document.createElement("canvas");
    hou_cv.width = hou_size;
    hou_cv.height = hou_size;
    var hou_ctx = hou_cv.getContext("2d");
    var hou_gradient = hou_ctx.createRadialGradient(hou_size / 2, hou_size / 2, 8, hou_size / 2, hou_size / 2, hou_size / 2);
    hou_gradient.addColorStop(0, "rgba(255, 60, 70, 0.5)");
    hou_gradient.addColorStop(0.45, "rgba(255, 40, 55, 0.16)");
    hou_gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
    hou_ctx.fillStyle = hou_gradient;
    hou_ctx.fillRect(0, 0, hou_size, hou_size);
    var hou_texture = new THREE.CanvasTexture(hou_cv);
    hou_texture.colorSpace = THREE.SRGBColorSpace;
    return hou_texture;
  }

  function hou_build_environment() {
    hou_state.hou_scene = new THREE.Scene();
    hou_state.hou_scene.background = new THREE.Color(0x07080c);
    hou_state.hou_scene.fog = new THREE.Fog(0x07080c, 18, 40);

    hou_state.hou_camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    hou_state.hou_cam_target = new THREE.Vector3(0, 0.76, 0);

    hou_state.hou_scene.add(new THREE.HemisphereLight(0xffffff, 0x0c101a, 1.0));

    var hou_key_light = new THREE.DirectionalLight(0xffffff, 2.2);
    hou_key_light.position.set(6, 9, 7);
    hou_state.hou_scene.add(hou_key_light);

    var hou_fill_light = new THREE.DirectionalLight(0x9fc2ff, 0.9);
    hou_fill_light.position.set(-7, 5, -6);
    hou_state.hou_scene.add(hou_fill_light);

    var hou_red_light = new THREE.PointLight(0xff2b3a, 3.0, 26);
    hou_red_light.position.set(-7, 3.4, -5);
    hou_state.hou_scene.add(hou_red_light);

    var hou_blue_light = new THREE.PointLight(0x3d6bff, 2.4, 26);
    hou_blue_light.position.set(7, 2.8, -5);
    hou_state.hou_scene.add(hou_blue_light);

    var hou_floor = new THREE.Mesh(
      new THREE.CircleGeometry(18, 72),
      new THREE.MeshStandardMaterial({ color: 0x0a0d13, metalness: 0.7, roughness: 0.45 })
    );
    hou_floor.rotation.x = -Math.PI / 2;
    hou_floor.position.y = -0.02;
    hou_state.hou_scene.add(hou_floor);

    var hou_grid = new THREE.GridHelper(34, 34, 0x243048, 0x141a24);
    hou_grid.position.y = 0.01;
    hou_grid.material.transparent = true;
    hou_grid.material.opacity = 0.45;
    hou_state.hou_scene.add(hou_grid);

    var hou_platform = new THREE.Mesh(
      new THREE.CylinderGeometry(4.6, 4.85, 0.22, 72),
      new THREE.MeshStandardMaterial({ color: 0x151b25, metalness: 0.85, roughness: 0.28 })
    );
    hou_platform.position.y = 0.11;
    hou_state.hou_scene.add(hou_platform);

    var hou_ring_red = new THREE.Mesh(
      new THREE.TorusGeometry(4.62, 0.03, 16, 140),
      new THREE.MeshBasicMaterial({ color: 0xff2b3a })
    );
    hou_ring_red.rotation.x = -Math.PI / 2;
    hou_ring_red.position.y = 0.23;
    hou_state.hou_scene.add(hou_ring_red);

    var hou_ring_blue = new THREE.Mesh(
      new THREE.TorusGeometry(4.1, 0.014, 12, 120),
      new THREE.MeshBasicMaterial({ color: 0x4d7bff, transparent: true, opacity: 0.75 })
    );
    hou_ring_blue.rotation.x = -Math.PI / 2;
    hou_ring_blue.position.y = 0.235;
    hou_state.hou_scene.add(hou_ring_blue);

    var hou_glow = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 7),
      new THREE.MeshBasicMaterial({
        map: hou_create_glow_texture(),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    hou_glow.position.set(0, 2.6, -1.2);
    hou_state.hou_scene.add(hou_glow);

    var hou_count = 300;
    var hou_positions = new Float32Array(hou_count * 3);
    for (var hou_i = 0; hou_i < hou_count; hou_i += 1) {
      hou_positions[hou_i * 3] = (Math.random() - 0.5) * 22;
      hou_positions[hou_i * 3 + 1] = Math.random() * 9 + 0.4;
      hou_positions[hou_i * 3 + 2] = (Math.random() - 0.5) * 16 - 1;
    }
    var hou_geo = new THREE.BufferGeometry();
    hou_geo.setAttribute("position", new THREE.BufferAttribute(hou_positions, 3));
    hou_state.hou_particles = new THREE.Points(
      hou_geo,
      new THREE.PointsMaterial({
        color: 0xff5566,
        size: 0.05,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    hou_state.hou_scene.add(hou_state.hou_particles);

    hou_state.hou_clock = new THREE.Clock();
  }

  /* ============ 车型切换 ============ */

  function hou_prepare_model(hou_model) {
    if (!hou_model.hou_beltline_s) {
      hou_model.hou_beltline_s = hou_sort_points(hou_model.hou_beltline);
      hou_model.hou_roof_s = hou_sort_points(hou_model.hou_roof);
      hou_model.hou_width_s = hou_sort_points(hou_model.hou_width);
    }
  }

  function hou_dispose_group(hou_group) {
    if (!hou_group) {
      return;
    }
    hou_group.traverse(function (hou_child) {
      if (hou_child.geometry) {
        hou_child.geometry.dispose();
      }
      if (hou_child.material) {
        if (Array.isArray(hou_child.material)) {
          hou_child.material.forEach(function (hou_mat) {
            hou_mat.dispose();
          });
        } else {
          hou_child.material.dispose();
        }
      }
    });
  }

  // 通用加载入口：切换车型只替换模型对象，展台、灯光、控制器保持不变
  function hou_load_car(hou_key) {
    var hou_model = hou_find_model(hou_key);
    if (!hou_model) {
      hou_show_error("未找到车型配置：" + hou_key);
      return;
    }
    if (!hou_model.hou_ready) {
      hou_show_error("「" + hou_model.hou_name.replace("（模型待制作）", "") + "」的 3D 模型尚未制作，当前仅提供特斯拉 Model 3 样例。");
      return;
    }

    hou_hide_error();
    hou_show_loading("正在按官方尺寸生成「" + hou_model.hou_name + "」立体车身…");

    setTimeout(function () {
      hou_prepare_model(hou_model);

      if (hou_state.hou_car) {
        hou_state.hou_scene.remove(hou_state.hou_car);
        hou_dispose_group(hou_state.hou_car);
        hou_state.hou_car = null;
      }

      hou_state.hou_car = hou_build_body(hou_model);
      hou_state.hou_car.rotation.y = hou_state.hou_target_rotation;
      hou_state.hou_scene.add(hou_state.hou_car);

      if (hou_info_name) {
        hou_info_name.textContent = hou_model.hou_name;
        hou_info_price.textContent = hou_model.hou_price;
        hou_info_range.textContent = hou_model.hou_range;
        hou_info_energy.textContent = hou_model.hou_energy;
        hou_info_size.textContent =
          (hou_model.hou_size.hou_l * 1000).toFixed(0) + "×" +
          (hou_model.hou_size.hou_w * 1000).toFixed(0) + "×" +
          (hou_model.hou_size.hou_h * 1000).toFixed(0) + " mm";
        hou_info_mode.textContent = "程序化建模";
      }

      hou_hide_loading();
      hou_log("车型模型加载完成", {
        hou_model: hou_model.hou_name,
        hou_source: "侧视轮廓放样建模（非外部模型文件）",
        hou_size: hou_model.hou_size,
        hou_parts: ["车身", "前挡风玻璃", "后挡风玻璃", "侧窗×6", "车轮×4", "车灯", "后视镜", "门把手"]
      });
    }, 30);
  }

  /* ============ 交互与渲染 ============ */

  function hou_resize() {
    if (!hou_state.hou_renderer || !hou_state.hou_camera) {
      return;
    }
    var hou_width = hou_stage.clientWidth;
    var hou_height = hou_stage.clientHeight;
    if (!hou_width || !hou_height) {
      return;
    }
    hou_state.hou_renderer.setSize(hou_width, hou_height, false);
    hou_state.hou_camera.aspect = hou_width / hou_height;
    hou_state.hou_camera.updateProjectionMatrix();
  }

  function hou_update_camera() {
    var hou_cam = hou_state.hou_camera;
    var hou_target = hou_state.hou_cam_target;
    var hou_phi = hou_state.hou_cam_phi;
    var hou_dist = hou_state.hou_cam_dist;
    hou_cam.position.set(
      hou_target.x + Math.cos(hou_phi) * 0.87 * hou_dist,
      hou_target.y + Math.sin(hou_phi) * hou_dist,
      hou_target.z + Math.cos(hou_phi) * 0.49 * hou_dist
    );
    hou_cam.lookAt(hou_target);
  }

  function hou_bind_interaction() {
    hou_canvas.addEventListener("pointerdown", function (hou_event) {
      hou_state.hou_dragging = true;
      hou_state.hou_prev_x = hou_event.clientX;
      hou_state.hou_prev_y = hou_event.clientY;
      hou_canvas.setPointerCapture(hou_event.pointerId);
    });

    hou_canvas.addEventListener("pointermove", function (hou_event) {
      if (!hou_state.hou_dragging || !hou_state.hou_car) {
        return;
      }
      hou_state.hou_target_rotation += (hou_event.clientX - hou_state.hou_prev_x) * 0.01;
      hou_state.hou_prev_x = hou_event.clientX;
      var hou_dy = hou_event.clientY - hou_state.hou_prev_y;
      hou_state.hou_prev_y = hou_event.clientY;
      hou_state.hou_cam_phi = hou_clamp(hou_state.hou_cam_phi + hou_dy * 0.002, 0.05, 0.92);
    });

    hou_canvas.addEventListener("pointerup", function (hou_event) {
      hou_state.hou_dragging = false;
      try {
        hou_canvas.releasePointerCapture(hou_event.pointerId);
      } catch (hou_err) {
        hou_log_error("释放指针捕获失败", hou_err);
      }
    });

    hou_canvas.addEventListener("pointercancel", function () {
      hou_state.hou_dragging = false;
    });

    hou_canvas.addEventListener("wheel", function (hou_event) {
      hou_event.preventDefault();
      hou_state.hou_cam_dist = hou_clamp(hou_state.hou_cam_dist + hou_event.deltaY * 0.004, 4.4, 13);
    }, { passive: false });
  }

  function hou_render_loop() {
    requestAnimationFrame(hou_render_loop);
    if (!hou_state.hou_renderer || !hou_state.hou_scene || !hou_state.hou_camera) {
      return;
    }
    var hou_delta = hou_state.hou_clock.getDelta();
    var hou_elapsed = hou_state.hou_clock.elapsedTime;

    if (hou_state.hou_car) {
      if (!hou_state.hou_dragging) {
        hou_state.hou_target_rotation += hou_delta * 0.16;
      }
      hou_state.hou_car.rotation.y += (hou_state.hou_target_rotation - hou_state.hou_car.rotation.y) * 0.1;
    }

    if (hou_state.hou_particles) {
      hou_state.hou_particles.rotation.y += hou_delta * 0.03;
    }

    hou_update_camera();
    hou_state.hou_camera.position.y += Math.sin(hou_elapsed * 0.7) * 0.012;
    hou_state.hou_camera.lookAt(hou_state.hou_cam_target);

    hou_state.hou_renderer.render(hou_state.hou_scene, hou_state.hou_camera);
  }

  function hou_build_select() {
    var hou_html = "";
    for (var hou_i = 0; hou_i < HOU_CAR3D_MODELS.length; hou_i += 1) {
      var hou_model = HOU_CAR3D_MODELS[hou_i];
      hou_html +=
        '<option value="' + hou_model.hou_key + '"' +
        (hou_model.hou_ready ? "" : " disabled") + ">" +
        hou_model.hou_name +
        "</option>";
    }
    hou_select.innerHTML = hou_html;
  }

  function hou_init() {
    if (typeof THREE === "undefined") {
      hou_show_error("Three.js 加载失败，请确认 js/three.min.js 存在。");
      return;
    }

    hou_build_select();

    try {
      hou_state.hou_renderer = new THREE.WebGLRenderer({ canvas: hou_canvas, antialias: true });
      hou_state.hou_renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      hou_state.hou_renderer.outputColorSpace = THREE.SRGBColorSpace;
    } catch (hou_render_error) {
      hou_show_error("当前浏览器不支持 WebGL，无法渲染 3D 展台。");
      hou_log_error("WebGL 初始化失败", hou_render_error);
      return;
    }

    hou_build_environment();
    hou_bind_interaction();
    hou_resize();
    hou_update_camera();
    hou_render_loop();

    hou_select.addEventListener("change", function () {
      hou_load_car(hou_select.value);
    });

    hou_reset.addEventListener("click", function () {
      hou_state.hou_target_rotation = 0;
      hou_state.hou_cam_phi = 0.30;
      hou_state.hou_cam_dist = 7.2;
      if (hou_state.hou_car) {
        hou_state.hou_car.rotation.y = 0;
      }
      hou_log("视角已复位", hou_select.value);
    });

    window.addEventListener("resize", hou_resize);
    if (window.ResizeObserver) {
      new ResizeObserver(hou_resize).observe(hou_stage);
    }

    hou_load_car(HOU_CAR3D_MODELS[0].hou_key);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hou_init);
  } else {
    hou_init();
  }
})();
