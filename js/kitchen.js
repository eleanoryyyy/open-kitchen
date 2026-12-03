/* 开放式厨房 · 第 1 阶段
   唯一场景底是 assets/phase1/room.jpg（1280×720）。
   不要把 1024 奶油底隔离物件图贴进场景，也不要用它们切换画面。
   不要用 _src/、蓝柜旧图、fridge-ingredients.jpg、oven-open.jpg、
   shelf-items.jpg、_src/_room-hits.png 作页面素材。
   旧叠加图已废弃（已移到 _src/overlays-v1-old-room/），不要再接。
   当前没有可视叠加：点击仍切换逻辑状态和旁白，只是暂时没有叠加图。
   水龙头叠加图等 room.jpg 改完朝向、VISUAL 写了新位置再接，不要按现在反着的方向接。
   糖/可乐已改到咖啡墙开放格，不再被冰箱门挡住，随时可点。
   开门拿冰箱食材等 VISUAL 写了新位置再接；旧食材热区已禁用。
   热区按房间 1280×720 坐标（VISUAL 第 10 节），缩放时一起缩放。
   面粉/糖/可乐可拿起，芯片用 cut/ 小图；再点同一样会放回去。 */

(function () {
  "use strict";

  var STAGE_W = 1280;
  var STAGE_H = 720;
  var MIN_HIT = 44;
  var ZOOM_STEP = 1.28;
  var AMBIENT = "午后的厨房，还什么都没开始。";
  var ASSETS = "assets/phase1/";
  var ROOM_SRC = ASSETS + "room.jpg";

  /* 新叠加图按 VISUAL 第 10 节写出的贴图位置再接。
     水龙头叠加即使 overlays/ 里已有 faucet-on.png，也等 room.jpg 改完朝向后再接。 */
  var OVERLAY_ART = [];

  /* 热区来自 VISUAL-phase1.md §10，按 room.jpg 1280×720。
     expand 收紧：不要把冰箱扩到整座岛台备餐面，也不要把咖啡机扩到面粉/糖/可乐。
     十一件冰箱食材的旧热区已禁用，等 VISUAL 写了新位置再接。 */
  var TARGETS = [
    {
      id: "faucet",
      kind: "toggle",
      label: "水龙头",
      x0: 540, y0: 348, x1: 580, y1: 420,
      expand: { preferLeft: 0.5, preferUp: 0.55, minX: 525, maxX: 595, minY: 335, maxY: 435 }
    },
    {
      id: "stove",
      kind: "toggle",
      label: "灶台",
      x0: 300, y0: 275, x1: 445, y1: 345,
      expand: { preferLeft: 0.5, preferUp: 0.7, minX: 290, maxX: 455, minY: 260, maxY: 350 }
    },
    {
      id: "oven",
      kind: "toggle",
      label: "烤箱门",
      x0: 330, y0: 335, x1: 425, y1: 460,
      expand: { preferLeft: 0.5, preferUp: 0.25, minX: 320, maxX: 440, minY: 332, maxY: 475 }
    },
    {
      id: "board",
      kind: "toggle",
      label: "案板",
      x0: 600, y0: 380, x1: 705, y1: 435,
      expand: { preferLeft: 0.5, preferUp: 0.35, minX: 590, maxX: 715, minY: 370, maxY: 450 }
    },
    {
      id: "bowl",
      kind: "toggle",
      label: "搅拌碗",
      x0: 675, y0: 355, x1: 735, y1: 405,
      expand: { preferLeft: 0.35, preferUp: 0.35, minX: 665, maxX: 750, minY: 345, maxY: 420 }
    },
    {
      id: "stools",
      kind: "toggle",
      label: "吧台椅",
      x0: 640, y0: 450, x1: 820, y1: 640,
      expand: { preferLeft: 0.5, preferUp: 0.5, minX: 630, maxX: 830, minY: 445, maxY: 655 }
    },
    {
      id: "flour",
      kind: "item",
      label: "面粉",
      name: "面粉",
      src: ASSETS + "cut/flour.png",
      x0: 935, y0: 100, x1: 985, y1: 165,
      expand: { preferLeft: 0.5, preferUp: 0.55, minX: 920, maxX: 990, minY: 90, maxY: 172 }
    },
    {
      id: "sugar",
      kind: "item",
      label: "糖",
      name: "糖",
      src: ASSETS + "cut/sugar.png",
      x0: 985, y0: 115, x1: 1025, y1: 170,
      expand: { preferLeft: 0.35, preferUp: 0.5, minX: 980, maxX: 1045, minY: 100, maxY: 174 }
    },
    {
      id: "cola",
      kind: "item",
      label: "可乐",
      name: "可乐",
      src: ASSETS + "cut/cola.png",
      x0: 930, y0: 175, x1: 975, y1: 225,
      expand: { preferLeft: 0.5, preferUp: 0.5, minX: 915, maxX: 990, minY: 168, maxY: 238 }
    },
    {
      id: "fridge",
      kind: "toggle",
      label: "冰箱门",
      /* 对开门整组：开着和关着都用同一热区 575,125,720,405。旧左侧门板坐标已作废。 */
      x0: 575, y0: 125, x1: 720, y1: 405,
      expand: { preferLeft: 0.15, preferUp: 0.5, minX: 570, maxX: 735, minY: 115, maxY: 405 }
    },
    {
      id: "coffee",
      kind: "toggle",
      label: "咖啡机",
      x0: 940, y0: 240, x1: 995, y1: 300,
      expand: { preferLeft: 0.5, preferUp: 0.2, minX: 925, maxX: 1015, minY: 230, maxY: 320 }
    }
  ];

  var ITEMS = TARGETS.filter(function (t) { return t.kind === "item"; });

  var state = {
    waterOn: false,
    fridgeOpen: false,
    ovenBaking: false,
    stoveOn: false,
    boardUsed: false,
    bowlMixed: false,
    stoolsPulled: false,
    coffeeOn: false,
    holding: [],
    scale: 1,
    x: 0,
    y: 0,
    minScale: 0.2,
    maxScale: 3.2
  };

  var viewport = document.getElementById("viewport");
  var stage = document.getElementById("stage");
  var roomImg = document.getElementById("room-img");
  var narrationEl = document.getElementById("narration");
  var handsEl = document.getElementById("hands");
  var handsList = document.getElementById("hands-list");

  var buttons = {};
  TARGETS.forEach(function (t) {
    buttons[t.id] = document.getElementById("hotspot-" + t.id);
  });

  var narrTimer = null;

  function targetById(id) {
    for (var i = 0; i < TARGETS.length; i++) {
      if (TARGETS[i].id === id) return TARGETS[i];
    }
    return null;
  }

  function placeRect(el, x0, y0, x1, y1) {
    el.style.left = (x0 / STAGE_W) * 100 + "%";
    el.style.top = (y0 / STAGE_H) * 100 + "%";
    el.style.width = ((x1 - x0) / STAGE_W) * 100 + "%";
    el.style.height = ((y1 - y0) / STAGE_H) * 100 + "%";
  }

  /* 把热区扩到屏幕上至少约 44px。只向外扩，始终盖住原始热区；
     扩的时候可按 prefer 偏向某一侧。碰到限制时宁可略小于 44px，
     也不要把中心挪到旁边物件，或扩到整座岛、整组柜子、木柜门、奶缸。 */
  function expandRect(rect, screenPerUnit, opts) {
    opts = opts || {};
    var need = MIN_HIT / screenPerUnit;
    var cx = (rect.x0 + rect.x1) / 2;
    var cy = (rect.y0 + rect.y1) / 2;
    var preferLeft = opts.preferLeft != null ? opts.preferLeft : 0.5;
    var preferUp = opts.preferUp != null ? opts.preferUp : 0.5;
    var origW = rect.x1 - rect.x0;
    var origH = rect.y1 - rect.y0;

    var x0 = rect.x0;
    var x1 = rect.x1;
    var y0 = rect.y0;
    var y1 = rect.y1;

    if (origW < need) {
      x0 = cx - need * preferLeft;
      x1 = x0 + need;
    }
    if (origH < need) {
      y0 = cy - need * preferUp;
      y1 = y0 + need;
    }

    // 扩展后仍要包住原始框，避免 prefer 把官方热区底部或把手一侧移出去
    x0 = Math.min(x0, rect.x0);
    x1 = Math.max(x1, rect.x1);
    y0 = Math.min(y0, rect.y0);
    y1 = Math.max(y1, rect.y1);

    if (opts.minX != null) x0 = Math.max(x0, opts.minX);
    if (opts.maxX != null) x1 = Math.min(x1, opts.maxX);
    if (opts.minY != null) y0 = Math.max(y0, opts.minY);
    if (opts.maxY != null) y1 = Math.min(y1, opts.maxY);
    if (x1 < x0) { var tx = x0; x0 = x1; x1 = tx; }
    if (y1 < y0) { var ty = y0; y0 = y1; y1 = ty; }

    return { x0: x0, y0: y0, x1: x1, y1: y1 };
  }

  function screenPerUnit() {
    var rect = stage.getBoundingClientRect();
    return rect.width / STAGE_W;
  }

  function isActive(t) {
    if (t.when === "fridgeOpen") return state.fridgeOpen;
    if (t.when === "fridgeClosed") return !state.fridgeOpen;
    return true;
  }

  function hitRect(t) {
    if (t.id === "fridge" && state.fridgeOpen && t.open) return t.open;
    return t;
  }

  function layoutHotspots() {
    var spu = screenPerUnit();
    if (!isFinite(spu) || spu <= 0) return;
    TARGETS.forEach(function (t) {
      var btn = buttons[t.id];
      if (!btn) return;
      if (!isActive(t)) {
        btn.hidden = true;
        return;
      }
      btn.hidden = false;
      var rect = hitRect(t);
      var hit = expandRect(rect, spu, rect.expand || t.expand || {});
      placeRect(btn, hit.x0, hit.y0, hit.x1, hit.y1);
    });
    /* 冰箱食材按钮留在 HTML 里，但旧坐标已作废，始终 hidden。 */
    ["egg","tomato","butter","rice","tofu","greens","broccoli","wing","toast","milk","pasta"].forEach(function (id) {
      var leftover = document.getElementById("hotspot-" + id);
      if (leftover) leftover.hidden = true;
    });
  }

  function clientToRoom(ev) {
    var rect = stage.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * STAGE_W,
      y: ((ev.clientY - rect.top) / rect.height) * STAGE_H
    };
  }

  /* 灶和烤箱、案板和碗、面粉和糖，以及案板/碗与冰箱（等距下冰箱在岛台后面）重叠时，按离当前有效热区中心更近的算。 */
  function pickTarget(ev, fallbackId) {
    var pos = clientToRoom(ev);
    var active = TARGETS.filter(isActive);
    var hits = active.filter(function (t) {
      var r = hitRect(t);
      return pos.x >= r.x0 && pos.x <= r.x1 && pos.y >= r.y0 && pos.y <= r.y1;
    });
    if (!hits.length) {
      hits = active.filter(function (t) {
        var btn = buttons[t.id];
        if (!btn || btn.hidden) return false;
        var r = btn.getBoundingClientRect();
        return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
      });
    }
    if (!hits.length) {
      var fb = targetById(fallbackId);
      return fb && isActive(fb) ? fb : null;
    }
    if (hits.length === 1) return hits[0];
    return hits.reduce(function (best, t) {
      var r = hitRect(t);
      var cx = (r.x0 + r.x1) / 2;
      var cy = (r.y0 + r.y1) / 2;
      var d = (pos.x - cx) * (pos.x - cx) + (pos.y - cy) * (pos.y - cy);
      return d < best.d ? { t: t, d: d } : best;
    }, { t: null, d: Infinity }).t;
  }

  function say(text) {
    narrationEl.classList.remove("is-fading");
    narrationEl.textContent = text;
    if (narrTimer) clearTimeout(narrTimer);
    narrTimer = setTimeout(function () {
      narrationEl.classList.add("is-fading");
      narrTimer = setTimeout(function () {
        narrationEl.classList.remove("is-fading");
        narrationEl.textContent = AMBIENT;
      }, 450);
    }, 2000);
  }

  /* 场景底始终是 room.jpg；有叠加图的状态只显示/隐藏对应矩形，不换底图。 */
  function keepRoom() {
    if (roomImg.getAttribute("src") !== ROOM_SRC) {
      roomImg.src = ROOM_SRC;
    }
  }

  function overlayEl(id) {
    return document.getElementById("overlay-" + id);
  }

  function setOverlay(id, on) {
    var el = overlayEl(id);
    if (el) el.hidden = !on;
  }

  function setPressed(id, on) {
    var btn = buttons[id];
    if (btn) btn.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function toggleWater() {
    state.waterOn = !state.waterOn;
    keepRoom();
    setOverlay("faucet", state.waterOn);
    setPressed("faucet", state.waterOn);
    say(state.waterOn ? "水流进水槽里。" : "水停了。");
  }

  function toggleFridge() {
    state.fridgeOpen = !state.fridgeOpen;
    keepRoom();
    setOverlay("fridge", state.fridgeOpen);
    setPressed("fridge", state.fridgeOpen);
    layoutHotspots();
    say(state.fridgeOpen ? "冰箱门开了，冷气漏出来一点。" : "门带上了。");
  }

  function toggleOven() {
    state.ovenBaking = !state.ovenBaking;
    keepRoom();
    setOverlay("oven", state.ovenBaking);
    setPressed("oven", state.ovenBaking);
    say(state.ovenBaking ? "烤箱亮起来，窗里暖暖的。" : "烤箱又暗下去了。");
  }

  function toggleStove() {
    state.stoveOn = !state.stoveOn;
    keepRoom();
    setOverlay("stove", state.stoveOn);
    setPressed("stove", state.stoveOn);
    say(state.stoveOn ? "灶上点起一小簇火。" : "火收了。");
  }

  function toggleBoard() {
    state.boardUsed = !state.boardUsed;
    keepRoom();
    setOverlay("board", state.boardUsed);
    setPressed("board", state.boardUsed);
    say(state.boardUsed ? "案板上多了几片西红柿。" : "案板又净了。");
  }

  function toggleBowl() {
    state.bowlMixed = !state.bowlMixed;
    keepRoom();
    setOverlay("bowl", state.bowlMixed);
    setPressed("bowl", state.bowlMixed);
    say(state.bowlMixed ? "碗里搅出一团面糊。" : "碗又空了。");
  }

  function toggleStools() {
    state.stoolsPulled = !state.stoolsPulled;
    keepRoom();
    setOverlay("stools", state.stoolsPulled);
    setPressed("stools", state.stoolsPulled);
    say(state.stoolsPulled ? "左边那把椅子拉开了一点。" : "椅子又推回去了。");
  }

  function toggleCoffee() {
    state.coffeeOn = !state.coffeeOn;
    keepRoom();
    setOverlay("coffee", state.coffeeOn);
    setPressed("coffee", state.coffeeOn);
    say(state.coffeeOn ? "咖啡机亮了，杯子里慢慢满起来。" : "咖啡机又安静了。");
  }

  function toggleHold(item) {
    var idx = state.holding.indexOf(item.id);
    if (idx >= 0) {
      state.holding.splice(idx, 1);
      say("把" + item.name + "放回去了。");
    } else {
      state.holding.push(item.id);
      say("拿了" + item.name + "。");
    }
    renderHands();
  }

  function itemById(id) {
    for (var i = 0; i < ITEMS.length; i++) {
      if (ITEMS[i].id === id) return ITEMS[i];
    }
    return null;
  }

  function renderHands() {
    handsList.innerHTML = "";
    if (!state.holding.length) {
      handsEl.hidden = true;
      return;
    }
    handsEl.hidden = false;
    state.holding.forEach(function (id) {
      var item = itemById(id);
      if (!item) return;
      var li = document.createElement("li");
      var img = document.createElement("img");
      img.src = item.src;
      img.alt = item.name;
      var cap = document.createElement("span");
      cap.textContent = item.name;
      li.appendChild(img);
      li.appendChild(cap);
      handsList.appendChild(li);
    });
  }

  var TOGGLES = {
    faucet: toggleWater,
    stove: toggleStove,
    oven: toggleOven,
    board: toggleBoard,
    bowl: toggleBowl,
    stools: toggleStools,
    fridge: toggleFridge,
    coffee: toggleCoffee
  };

  function onHotspotClick(fallbackId, ev) {
    ev.preventDefault();
    ev.stopPropagation();
    var target = pickTarget(ev, fallbackId);
    if (!target) return;
    if (target.kind === "item") {
      toggleHold(target);
      return;
    }
    var fn = TOGGLES[target.id];
    if (fn) fn();
  }

  TARGETS.forEach(function (t) {
    buttons[t.id].addEventListener("click", function (ev) {
      onHotspotClick(t.id, ev);
    });
  });

  /* ---------- 缩放 / 全景 / 拖移 / 双指 ---------- */

  function applyTransform() {
    stage.style.transform =
      "translate(" + state.x + "px, " + state.y + "px) scale(" + state.scale + ")";
  }

  function viewportSize() {
    var r = viewport.getBoundingClientRect();
    return { w: r.width, h: r.height, left: r.left, top: r.top };
  }

  function fitToView() {
    var vp = viewportSize();
    var pad = 12;
    var s = Math.min((vp.w - pad * 2) / STAGE_W, (vp.h - pad * 2) / STAGE_H);
    if (!isFinite(s) || s <= 0) s = 0.3;
    state.minScale = s * 0.85;
    state.maxScale = Math.max(3.2, s * 4);
    state.scale = s;
    state.x = (vp.w - STAGE_W * s) / 2;
    state.y = (vp.h - STAGE_H * s) / 2;
    applyTransform();
    layoutHotspots();
  }

  function clampPan() {
    var vp = viewportSize();
    var w = STAGE_W * state.scale;
    var h = STAGE_H * state.scale;
    if (w <= vp.w) {
      state.x = (vp.w - w) / 2;
    } else {
      var minX = vp.w - w - 40;
      var maxX = 40;
      state.x = Math.min(maxX, Math.max(minX, state.x));
    }
    if (h <= vp.h) {
      state.y = (vp.h - h) / 2;
    } else {
      var minY = vp.h - h - 40;
      var maxY = 40;
      state.y = Math.min(maxY, Math.max(minY, state.y));
    }
  }

  function zoomAt(factor, clientX, clientY) {
    var vp = viewportSize();
    var prev = state.scale;
    var next = Math.min(state.maxScale, Math.max(state.minScale, prev * factor));
    if (next === prev) return;
    var cx = clientX - vp.left;
    var cy = clientY - vp.top;
    state.x = cx - (cx - state.x) * (next / prev);
    state.y = cy - (cy - state.y) * (next / prev);
    state.scale = next;
    clampPan();
    applyTransform();
    layoutHotspots();
  }

  function zoomByButton(factor) {
    var vp = viewportSize();
    zoomAt(factor, vp.left + vp.w / 2, vp.top + vp.h / 2);
  }

  document.getElementById("btn-zoom-in").addEventListener("click", function () {
    zoomByButton(ZOOM_STEP);
  });
  document.getElementById("btn-zoom-out").addEventListener("click", function () {
    zoomByButton(1 / ZOOM_STEP);
  });
  document.getElementById("btn-fit").addEventListener("click", function () {
    fitToView();
  });

  viewport.addEventListener(
    "wheel",
    function (ev) {
      ev.preventDefault();
      var factor = ev.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP;
      if (Math.abs(ev.deltaY) < 40) {
        factor = ev.deltaY < 0 ? 1.08 : 1 / 1.08;
      }
      zoomAt(factor, ev.clientX, ev.clientY);
    },
    { passive: false }
  );

  var drag = {
    active: false,
    moved: false,
    id: null,
    lastX: 0,
    lastY: 0
  };

  function isHotspotEvent(ev) {
    var el = ev.target;
    return el && el.closest && el.closest(".hotspot, .zoom-bar, .hands, button");
  }

  viewport.addEventListener("pointerdown", function (ev) {
    if (ev.pointerType === "mouse" && ev.button !== 0) return;
    if (isHotspotEvent(ev) && !drag.active) return;

    if (!drag.active) {
      drag.active = true;
      drag.moved = false;
      drag.id = ev.pointerId;
      drag.lastX = ev.clientX;
      drag.lastY = ev.clientY;
      try {
        viewport.setPointerCapture(ev.pointerId);
      } catch (e) {}
    }
  });

  viewport.addEventListener("pointermove", function (ev) {
    if (!drag.active || ev.pointerId !== drag.id) return;
    var dx = ev.clientX - drag.lastX;
    var dy = ev.clientY - drag.lastY;
    if (!drag.moved && dx * dx + dy * dy < 16) return;
    drag.moved = true;
    drag.lastX = ev.clientX;
    drag.lastY = ev.clientY;
    viewport.classList.add("is-panning");
    state.x += dx;
    state.y += dy;
    clampPan();
    applyTransform();
  });

  function endDrag(ev) {
    if (!drag.active || (ev && ev.pointerId !== drag.id)) return;
    drag.active = false;
    drag.id = null;
    viewport.classList.remove("is-panning");
  }

  viewport.addEventListener("pointerup", endDrag);
  viewport.addEventListener("pointercancel", endDrag);

  var pinch = { dist: 0, cx: 0, cy: 0, active: false };

  function touchDistance(t1, t2) {
    var dx = t1.clientX - t2.clientX;
    var dy = t1.clientY - t2.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  viewport.addEventListener(
    "touchstart",
    function (ev) {
      if (ev.touches.length === 2) {
        ev.preventDefault();
        pinch.active = true;
        pinch.dist = touchDistance(ev.touches[0], ev.touches[1]);
        pinch.cx = (ev.touches[0].clientX + ev.touches[1].clientX) / 2;
        pinch.cy = (ev.touches[0].clientY + ev.touches[1].clientY) / 2;
        drag.active = false;
      }
    },
    { passive: false }
  );

  viewport.addEventListener(
    "touchmove",
    function (ev) {
      if (pinch.active && ev.touches.length === 2) {
        ev.preventDefault();
        var dist = touchDistance(ev.touches[0], ev.touches[1]);
        var cx = (ev.touches[0].clientX + ev.touches[1].clientX) / 2;
        var cy = (ev.touches[0].clientY + ev.touches[1].clientY) / 2;
        if (pinch.dist > 0) {
          zoomAt(dist / pinch.dist, pinch.cx, pinch.cy);
        }
        state.x += cx - pinch.cx;
        state.y += cy - pinch.cy;
        clampPan();
        applyTransform();
        pinch.dist = dist;
        pinch.cx = cx;
        pinch.cy = cy;
      }
    },
    { passive: false }
  );

  viewport.addEventListener("touchend", function (ev) {
    if (ev.touches.length < 2) pinch.active = false;
  });

  window.addEventListener("resize", function () {
    fitToView();
  });

  function preload() {
    [ROOM_SRC]
      .concat(OVERLAY_ART.map(function (art) { return art.src; }))
      .concat(ITEMS.map(function (it) { return it.src; }))
      .forEach(function (src) {
        var img = new Image();
        img.src = src;
      });
  }

  preload();
  fitToView();
})();
