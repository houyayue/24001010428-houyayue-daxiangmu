/*
姓名：侯雅月 | 学号：24001010428
时间：2026-11-30 | 大模型：Kimi-K3.1-Pro
*/

(() => {
  "use strict";

  const hou_canvas = document.getElementById("hou_background_canvas");
  const hou_context = hou_canvas.getContext("2d");
  const hou_glow = document.querySelector(".hou_pointer_glow");
  const hou_nav_cards = document.querySelectorAll(".hou_nav_card");
  const hou_reduced_motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hou_fine_pointer = window.matchMedia("(pointer: fine)");
  const hou_pointer = { hou_x: 0, hou_y: 0, hou_active: false };
  let hou_particles = [];
  let hou_canvas_width = 0;
  let hou_canvas_height = 0;
  let hou_pixel_ratio = 1;
  let hou_animation_id = 0;

  function hou_random_between(hou_min, hou_max) {
    return Math.random() * (hou_max - hou_min) + hou_min;
  }

  function hou_create_particles() {
    const hou_particle_count = Math.min(90, Math.floor((hou_canvas_width * hou_canvas_height) / 17000));
    hou_particles = Array.from({ length: hou_particle_count }, () => ({
      hou_x: Math.random() * hou_canvas_width,
      hou_y: Math.random() * hou_canvas_height,
      hou_vx: hou_random_between(-0.18, 0.18),
      hou_vy: hou_random_between(-0.18, 0.18),
      hou_radius: hou_random_between(0.7, 1.9),
      hou_alpha: hou_random_between(0.18, 0.62)
    }));
  }

  function hou_resize_canvas() {
    hou_canvas_width = window.innerWidth;
    hou_canvas_height = window.innerHeight;
    hou_pixel_ratio = Math.min(window.devicePixelRatio || 1, 2);
    hou_canvas.width = Math.floor(hou_canvas_width * hou_pixel_ratio);
    hou_canvas.height = Math.floor(hou_canvas_height * hou_pixel_ratio);
    hou_canvas.style.width = `${hou_canvas_width}px`;
    hou_canvas.style.height = `${hou_canvas_height}px`;
    hou_context.setTransform(hou_pixel_ratio, 0, 0, hou_pixel_ratio, 0, 0);
    hou_create_particles();

    if (hou_reduced_motion.matches) {
      hou_draw_scene(false);
    }
  }

  function hou_update_particle(hou_particle) {
    hou_particle.hou_x += hou_particle.hou_vx;
    hou_particle.hou_y += hou_particle.hou_vy;

    if (hou_particle.hou_x < -10) hou_particle.hou_x = hou_canvas_width + 10;
    if (hou_particle.hou_x > hou_canvas_width + 10) hou_particle.hou_x = -10;
    if (hou_particle.hou_y < -10) hou_particle.hou_y = hou_canvas_height + 10;
    if (hou_particle.hou_y > hou_canvas_height + 10) hou_particle.hou_y = -10;

    if (hou_pointer.hou_active) {
      const hou_dx = hou_particle.hou_x - hou_pointer.hou_x;
      const hou_dy = hou_particle.hou_y - hou_pointer.hou_y;
      const hou_distance = Math.hypot(hou_dx, hou_dy);

      if (hou_distance < 150 && hou_distance > 0) {
        const hou_force = (150 - hou_distance) / 150;
        hou_particle.hou_x += (hou_dx / hou_distance) * hou_force * 0.7;
        hou_particle.hou_y += (hou_dy / hou_distance) * hou_force * 0.7;
      }
    }
  }

  function hou_draw_connections() {
    for (let hou_first_index = 0; hou_first_index < hou_particles.length; hou_first_index += 1) {
      const hou_first = hou_particles[hou_first_index];

      for (let hou_second_index = hou_first_index + 1; hou_second_index < hou_particles.length; hou_second_index += 1) {
        const hou_second = hou_particles[hou_second_index];
        const hou_dx = hou_first.hou_x - hou_second.hou_x;
        const hou_dy = hou_first.hou_y - hou_second.hou_y;
        const hou_distance = Math.hypot(hou_dx, hou_dy);

        if (hou_distance < 115) {
          const hou_opacity = (1 - hou_distance / 115) * 0.13;
          hou_context.beginPath();
          hou_context.moveTo(hou_first.hou_x, hou_first.hou_y);
          hou_context.lineTo(hou_second.hou_x, hou_second.hou_y);
          hou_context.strokeStyle = `rgba(200, 245, 106, ${hou_opacity})`;
          hou_context.lineWidth = 0.7;
          hou_context.stroke();
        }
      }

      if (hou_pointer.hou_active) {
        const hou_pointer_distance = Math.hypot(hou_first.hou_x - hou_pointer.hou_x, hou_first.hou_y - hou_pointer.hou_y);
        if (hou_pointer_distance < 160) {
          hou_context.beginPath();
          hou_context.moveTo(hou_first.hou_x, hou_first.hou_y);
          hou_context.lineTo(hou_pointer.hou_x, hou_pointer.hou_y);
          hou_context.strokeStyle = `rgba(200, 245, 106, ${(1 - hou_pointer_distance / 160) * 0.22})`;
          hou_context.lineWidth = 0.8;
          hou_context.stroke();
        }
      }
    }
  }

  function hou_draw_scene(hou_should_animate = true) {
    hou_context.clearRect(0, 0, hou_canvas_width, hou_canvas_height);

    const hou_background_gradient = hou_context.createRadialGradient(
      hou_canvas_width * 0.75,
      hou_canvas_height * 0.25,
      0,
      hou_canvas_width * 0.75,
      hou_canvas_height * 0.25,
      hou_canvas_width * 0.75
    );
    hou_background_gradient.addColorStop(0, "rgba(44, 65, 43, 0.22)");
    hou_background_gradient.addColorStop(1, "rgba(10, 13, 12, 0)");
    hou_context.fillStyle = hou_background_gradient;
    hou_context.fillRect(0, 0, hou_canvas_width, hou_canvas_height);

    hou_particles.forEach((hou_particle) => {
      if (hou_should_animate) hou_update_particle(hou_particle);
      hou_context.beginPath();
      hou_context.arc(hou_particle.hou_x, hou_particle.hou_y, hou_particle.hou_radius, 0, Math.PI * 2);
      hou_context.fillStyle = `rgba(215, 235, 195, ${hou_particle.hou_alpha})`;
      hou_context.fill();
    });

    hou_draw_connections();

    if (hou_should_animate && !hou_reduced_motion.matches) {
      hou_animation_id = window.requestAnimationFrame(() => hou_draw_scene(true));
    }
  }

  function hou_handle_pointer_move(hou_event) {
    hou_pointer.hou_x = hou_event.clientX;
    hou_pointer.hou_y = hou_event.clientY;
    hou_pointer.hou_active = true;

    if (hou_fine_pointer.matches && !hou_reduced_motion.matches) {
      hou_glow.style.opacity = "1";
      hou_glow.style.transform = `translate3d(${hou_event.clientX}px, ${hou_event.clientY}px, 0)`;
    }
  }

  function hou_handle_pointer_leave() {
    hou_pointer.hou_active = false;
    hou_glow.style.opacity = "0";
  }

  function hou_bind_card_motion(hou_card) {
    hou_card.addEventListener("pointermove", (hou_event) => {
      if (!hou_fine_pointer.matches || hou_reduced_motion.matches) return;

      const hou_bounds = hou_card.getBoundingClientRect();
      const hou_local_x = hou_event.clientX - hou_bounds.left;
      const hou_local_y = hou_event.clientY - hou_bounds.top;
      const hou_rotate_y = ((hou_local_x / hou_bounds.width) - 0.5) * 7;
      const hou_rotate_x = (0.5 - (hou_local_y / hou_bounds.height)) * 7;

      hou_card.style.setProperty("--hou_glow_x", `${hou_local_x}px`);
      hou_card.style.setProperty("--hou_glow_y", `${hou_local_y}px`);
      hou_card.style.transform = `perspective(850px) rotateX(${hou_rotate_x}deg) rotateY(${hou_rotate_y}deg) translateY(-5px)`;
    });

    hou_card.addEventListener("pointerleave", () => {
      hou_card.style.transform = "perspective(850px) rotateX(0deg) rotateY(0deg) translateY(0)";
    });
  }

  function hou_handle_motion_change() {
    window.cancelAnimationFrame(hou_animation_id);
    hou_draw_scene(!hou_reduced_motion.matches);
  }

  hou_resize_canvas();
  hou_draw_scene(!hou_reduced_motion.matches);
  hou_nav_cards.forEach(hou_bind_card_motion);

  window.addEventListener("resize", hou_resize_canvas);
  window.addEventListener("pointermove", hou_handle_pointer_move, { passive: true });
  document.documentElement.addEventListener("mouseleave", hou_handle_pointer_leave);
  hou_reduced_motion.addEventListener("change", hou_handle_motion_change);
})();
