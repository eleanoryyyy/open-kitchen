/* 开放式厨房 · 第 1 阶段
   只用 assets/phase1/ 里给页面用的状态图和 cut/ 小图。
   不要用 _src/、蓝柜旧图，也不要把总览图接进页面。
   热区坐标按 1024×1024 图，页面缩放时按比例映射。
   再点同一样食材会放回去。 */

(function () {
  "use strict";

  var STAGE_W = 1560;
  var STAGE_H = 1580;
  var IMG = 1024;
  var MIN_HIT = 44;
  var ZOOM_STEP = 1.28;
  var AMBIENT = "午后的厨房，还什么都没开始。";

  var ASSETS = "assets/phase1/";

  var islandSrc = {
    off: ASSETS + "island-sink-off.jpg",
    on: ASSETS + "island-sink-on.jpg"
  };
  var fridgeSrc = {
    closed: ASSETS + "fridge-closed.jpg",
    open: ASSETS + "fridge-open.jpg"
  };
  var ovenSrc = {
    closed: ASSETS + "oven-closed.jpg",
    baking: ASSETS + "oven-baking.jpg"
  };
  var stoveSrc = {
    off: ASSETS + "stove-off.jpg",
    on: ASSETS + "stove-on.jpg"
  };
  var boardSrc = {
    empty: ASSETS + "board-empty.jpg",
    used: ASSETS + "board-used.jpg"
  };
  var bowlSrc = {
    empty: ASSETS + "bowl-empty.jpg",
    mixed: ASSETS + "bowl-mixed.jpg"
  };
  var stoolsSrc = {
    parked: ASSETS + "stools.jpg",
    pulled: ASSETS + "stools-pulled.jpg"
  };
  var coffeeSrc = {
    off: ASSETS + "coffee-off.jpg",
    on: ASSETS + "coffee-on.jpg"
  };

  // 高黑龙头，约 x 468–560，y 188–300。不要扩到整座岛或水槽。
  var FAUCET = { x0: 468, y0: 188, x1: 560, y1: 300, sinkLimitY: 310 };

  // 关着的冰箱箱体；开着时门往左开，箱体更宽。门上四格不单独设热区。
  var FRIDGE_BODY = {
    closed: { x0: 358, y0: 71, x1: 778, y1: 938 },
    open: { x0: 197, y0: 71, x1: 779, y1: 920 }
  };

  // 黑色烤箱门和把手。关着这张约 x 500–690，y 370–730。
  // 实际黑门左侧约到 450，扩触区时优先往左，避免点到两边浅木柜门。
  var OVEN_DOOR = { x0: 500, y0: 370, x1: 690, y1: 730, woodLeft: 448, woodRight: 688 };

  // 黑色灶面和旋钮。不要点亮两边柜门或吊柜/烟机。
  var STOVE_TOP = { x0: 385, y0: 300, x1: 725, y1: 538, minX: 375, maxX: 735, minY: 290, maxY: 545 };

  // 整块案板。
  var BOARD = { x0: 220, y0: 310, x1: 800, y1: 785 };

  // 碗本身。旁边的勺不必单独设热区。
  var BOWL = { x0: 255, y0: 275, x1: 715, y1: 665 };

  // 点任意一把椅子切换；也可用整组热区。
  var STOOLS = { x0: 230, y0: 175, x1: 820, y1: 850 };

  // 只点白咖啡机，不要把整组柜子或银奶缸当热区。
  var COFFEE = { x0: 395, y0: 250, x1: 548, y1: 505, minX: 385, maxX: 555, minY: 235, maxY: 515 };

  var INGREDIENTS = [
    { id: "egg", name: "蛋", src: ASSETS + "cut/egg.png", x0: 400, y0: 225, x1: 505, y1: 295 },
    { id: "tomato", name: "西红柿", src: ASSETS + "cut/tomato.png", x0: 500, y0: 255, x1: 610, y1: 335 },
    { id: "butter", name: "黄油", src: ASSETS + "cut/butter.png", x0: 398, y0: 338, x1: 498, y1: 412 },
    { id: "rice", name: "米饭", src: ASSETS + "cut/rice.png", x0: 500, y0: 358, x1: 608, y1: 442 },
    { id: "tofu", name: "豆腐", src: ASSETS + "cut/tofu.png", x0: 398, y0: 448, x1: 492, y1: 535 },
    { id: "greens", name: "青菜", src: ASSETS + "cut/greens.png", x0: 488, y0: 458, x1: 560, y1: 558 },
    { id: "broccoli", name: "西兰花", src: ASSETS + "cut/broccoli.png", x0: 540, y0: 478, x1: 632, y1: 572 },
    { id: "wing", name: "鸡翅", src: ASSETS + "cut/wing.png", x0: 398, y0: 558, x1: 518, y1: 642 },
    { id: "toast", name: "吐司", src: ASSETS + "cut/toast.png", x0: 508, y0: 608, x1: 608, y1: 688 },
    { id: "milk", name: "牛奶", src: ASSETS + "cut/milk.png", x0: 408, y0: 658, x1: 468, y1: 782 },
    { id: "pasta", name: "意面", src: ASSETS + "cut/pasta.png", x0: 472, y0: 718, x1: 608, y1: 812 }
  ];

  var SHELF_ITEMS = [
    { id: "flour", name: "面粉", src: ASSETS + "cut/flour.png", x0: 455, y0: 205, x1: 620, y1: 425 },
    { id: "sugar", name: "糖", src: ASSETS + "cut/sugar.png", x0: 488, y0: 448, x1: 615, y1: 608 },
    { id: "cola", name: "可乐", src: ASSETS + "cut/cola.png", x0: 505, y0: 665, x1: 605, y1: 812 }
  ];

  var ALL_ITEMS = INGREDIENTS.concat(SHELF_ITEMS);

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
  var narrationEl = document.getElementById("narration");
  var islandImg = document.getElementById("island-img");
  var fridgeImg = document.getElementById("fridge-img");
  var ovenImg = document.getElementById("oven-img");
  var stoveImg = document.getElementById("stove-img");
  var boardImg = document.getElementById("board-img");
  var bowlImg = document.getElementById("bowl-img");
  var stoolsImg = document.getElementById("stools-img");
  var coffeeImg = document.getElementById("coffee-img");
  var faucetBtn = document.getElementById("hotspot-faucet");
  var fridgeBtn = document.getElementById("hotspot-fridge");
  var ovenBtn = document.getElementById("hotspot-oven");
  var stoveBtn = document.getElementById("hotspot-stove");
  var boardBtn = document.getElementById("hotspot-board");
  var bowlBtn = document.getElementById("hotspot-bowl");
  var stoolsBtn = document.getElementById("hotspot-stools");
  var coffeeBtn = document.getElementById("hotspot-coffee");
  var ingredientLayer = document.getElementById("ingredient-layer");
  var shelfLayer = document.getElementById("shelf-layer");
  var handsEl = document.getElementById("hands");
  var handsList = document.getElementById("hands-list");

  var narrTimer = null;
  var ingredientBtns = {};
  var shelfBtns = {};

  function buildItemButtons(items, layer, btnMap, className, onClick) {
    items.forEach(function (item) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hotspot " + className;
      btn.dataset.id = item.id;
      btn.setAttribute("aria-label", "拿起" + item.name);
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        onClick(item.id, ev);
      });
      layer.appendChild(btn);
      btnMap[item.id] = btn;
    });
  }

  function placeRect(el, x0, y0, x1, y1) {
    el.style.left = (x0 / IMG) * 100 + "%";
    el.style.top = (y0 / IMG) * 100 + "%";
    el.style.width = ((x1 - x0) / IMG) * 100 + "%";
    el.style.height = ((y1 - y0) / IMG) * 100 + "%";
  }

  /* 把热区扩到屏幕上至少约 44px。尽量保持原始中心，碰到限制时宁可略小于 44px，也不要把中心挪到别的物件上。 */
  function expandRect(rect, screenPerUnit, opts) {
    opts = opts || {};
    var need = MIN_HIT / screenPerUnit;
    var cx = (rect.x0 + rect.x1) / 2;
    var cy = (rect.y0 + rect.y1) / 2;
    var preferLeft = opts.preferLeft != null ? opts.preferLeft : 0.5;
    var preferUp = opts.preferUp != null ? opts.preferUp : 0.5;

    var w = Math.max(rect.x1 - rect.x0, need);
    var h = Math.max(rect.y1 - rect.y0, need);
    var x0 = cx - w * preferLeft;
    var x1 = x0 + w;
    var y0 = cy - h * preferUp;
    var y1 = y0 + h;

    // 只裁到允许范围内，不再把整框平移，以免中心跑到旁边那件食材上
    if (opts.minX != null) x0 = Math.max(x0, opts.minX);
    if (opts.maxX != null) x1 = Math.min(x1, opts.maxX);
    if (opts.minY != null) y0 = Math.max(y0, opts.minY);
    if (opts.maxY != null) y1 = Math.min(y1, opts.maxY);
    if (x1 < x0) { var tx = x0; x0 = x1; x1 = tx; }
    if (y1 < y0) { var ty = y0; y0 = y1; y1 = ty; }

    return { x0: x0, y0: y0, x1: x1, y1: y1 };
  }

  function screenPerUnit(propEl) {
    var rect = propEl.getBoundingClientRect();
    return rect.width / IMG;
  }

  function layoutHotspots() {
    var faucetSPU = screenPerUnit(document.getElementById("prop-island"));
    var faucet = expandRect(FAUCET, faucetSPU, {
      preferLeft: 0.5,
      preferUp: 0.85,
      maxY: FAUCET.sinkLimitY,
      minY: 80,
      minX: 400,
      maxX: 640
    });
    placeRect(faucetBtn, faucet.x0, faucet.y0, faucet.x1, faucet.y1);

    var fridgeSPU = screenPerUnit(document.getElementById("prop-fridge"));
    var body = state.fridgeOpen ? FRIDGE_BODY.open : FRIDGE_BODY.closed;
    var bodyHit = expandRect(body, fridgeSPU, {});
    placeRect(fridgeBtn, bodyHit.x0, bodyHit.y0, bodyHit.x1, bodyHit.y1);

    INGREDIENTS.forEach(function (item) {
      var hit = expandRect(item, fridgeSPU, {
        minX: 370,
        maxX: 650,
        minY: 200,
        maxY: 830
      });
      placeRect(ingredientBtns[item.id], hit.x0, hit.y0, hit.x1, hit.y1);
    });

    var ovenSPU = screenPerUnit(document.getElementById("prop-oven"));
    var oven = expandRect(OVEN_DOOR, ovenSPU, {
      preferLeft: 0.85,
      preferUp: 0.5,
      minX: OVEN_DOOR.woodLeft,
      maxX: OVEN_DOOR.woodRight
    });
    placeRect(ovenBtn, oven.x0, oven.y0, oven.x1, oven.y1);

    var stoveSPU = screenPerUnit(document.getElementById("prop-stove"));
    var stove = expandRect(STOVE_TOP, stoveSPU, {
      preferLeft: 0.5,
      preferUp: 0.6,
      minX: STOVE_TOP.minX,
      maxX: STOVE_TOP.maxX,
      minY: STOVE_TOP.minY,
      maxY: STOVE_TOP.maxY
    });
    placeRect(stoveBtn, stove.x0, stove.y0, stove.x1, stove.y1);

    var boardSPU = screenPerUnit(document.getElementById("prop-board"));
    var board = expandRect(BOARD, boardSPU, {});
    placeRect(boardBtn, board.x0, board.y0, board.x1, board.y1);

    var bowlSPU = screenPerUnit(document.getElementById("prop-bowl"));
    var bowl = expandRect(BOWL, bowlSPU, {
      preferLeft: 0.7,
      preferUp: 0.75,
      maxX: 720,
      maxY: 670
    });
    placeRect(bowlBtn, bowl.x0, bowl.y0, bowl.x1, bowl.y1);

    var stoolsSPU = screenPerUnit(document.getElementById("prop-stools"));
    var stools = expandRect(STOOLS, stoolsSPU, {});
    placeRect(stoolsBtn, stools.x0, stools.y0, stools.x1, stools.y1);

    var coffeeSPU = screenPerUnit(document.getElementById("prop-coffee"));
    var coffee = expandRect(COFFEE, coffeeSPU, {
      preferLeft: 0.55,
      preferUp: 0.55,
      minX: COFFEE.minX,
      maxX: COFFEE.maxX,
      minY: COFFEE.minY,
      maxY: COFFEE.maxY
    });
    placeRect(coffeeBtn, coffee.x0, coffee.y0, coffee.x1, coffee.y1);

    var shelfSPU = screenPerUnit(document.getElementById("prop-shelf"));
    SHELF_ITEMS.forEach(function (item) {
      var hit = expandRect(item, shelfSPU, {
        minX: 440,
        maxX: 640
      });
      placeRect(shelfBtns[item.id], hit.x0, hit.y0, hit.x1, hit.y1);
    });
  }

  function clientToImage(ev, propEl) {
    var rect = propEl.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * IMG,
      y: ((ev.clientY - rect.top) / rect.height) * IMG
    };
  }

  function pickItemFromEvent(ev, items, btnMap, propId) {
    var propEl = document.getElementById(propId);
    var pos = clientToImage(ev, propEl);
    var hits = items.filter(function (it) {
      return pos.x >= it.x0 && pos.x <= it.x1 && pos.y >= it.y0 && pos.y <= it.y1;
    });
    if (!hits.length) {
      hits = items.filter(function (it) {
        var r = btnMap[it.id].getBoundingClientRect();
        return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
      });
    }
    if (!hits.length) return null;
    if (hits.length === 1) return hits[0];
    var propBox = propEl.getBoundingClientRect();
    return hits.reduce(function (best, it) {
      var cx = propBox.left + (((it.x0 + it.x1) / 2) / IMG) * propBox.width;
      var cy = propBox.top + (((it.y0 + it.y1) / 2) / IMG) * propBox.height;
      var d = (ev.clientX - cx) * (ev.clientX - cx) + (ev.clientY - cy) * (ev.clientY - cy);
      return d < best.d ? { item: it, d: d } : best;
    }, { item: null, d: Infinity }).item;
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

  function toggleWater() {
    state.waterOn = !state.waterOn;
    islandImg.src = state.waterOn ? islandSrc.on : islandSrc.off;
    islandImg.alt = state.waterOn ? "岛台上的水槽和高颈龙头，水开着" : "岛台上的水槽和高颈龙头，水关着";
    faucetBtn.setAttribute("aria-pressed", state.waterOn ? "true" : "false");
    say(state.waterOn ? "水流进水槽里。" : "水停了。");
  }

  function setFridgeOpen(open) {
    state.fridgeOpen = open;
    fridgeImg.src = open ? fridgeSrc.open : fridgeSrc.closed;
    fridgeImg.alt = open ? "不锈钢冰箱，门开着，里面有食材" : "不锈钢冰箱，门关着";
    fridgeBtn.setAttribute("aria-pressed", open ? "true" : "false");
    ingredientLayer.hidden = !open;
    INGREDIENTS.forEach(function (item) {
      ingredientBtns[item.id].hidden = !open;
    });
    layoutHotspots();
  }

  function toggleFridge() {
    setFridgeOpen(!state.fridgeOpen);
    say(state.fridgeOpen ? "冰箱门开了，冷气漏出来一点。" : "门带上了。");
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

  function onFridgeItemClick(fallbackId, ev) {
    if (!state.fridgeOpen) return;
    var item = pickItemFromEvent(ev, INGREDIENTS, ingredientBtns, "prop-fridge") || itemById(fallbackId);
    if (!item) return;
    toggleHold(item);
  }

  function onShelfItemClick(fallbackId, ev) {
    var item = pickItemFromEvent(ev, SHELF_ITEMS, shelfBtns, "prop-shelf") || itemById(fallbackId);
    if (!item) return;
    toggleHold(item);
  }

  function itemById(id) {
    for (var i = 0; i < ALL_ITEMS.length; i++) {
      if (ALL_ITEMS[i].id === id) return ALL_ITEMS[i];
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

  function toggleOven() {
    state.ovenBaking = !state.ovenBaking;
    ovenImg.src = state.ovenBaking ? ovenSrc.baking : ovenSrc.closed;
    ovenImg.alt = state.ovenBaking ? "后柜里的烤箱，正在烘烤" : "后柜里的烤箱，门关着";
    ovenBtn.setAttribute("aria-pressed", state.ovenBaking ? "true" : "false");
    say(state.ovenBaking ? "烤箱亮起来，窗里暖暖的。" : "烤箱又暗下去了。");
  }

  function toggleStove() {
    state.stoveOn = !state.stoveOn;
    stoveImg.src = state.stoveOn ? stoveSrc.on : stoveSrc.off;
    stoveImg.alt = state.stoveOn ? "后柜灶台，炉开着，灶眼上有火" : "后柜灶台，炉关着";
    stoveBtn.setAttribute("aria-pressed", state.stoveOn ? "true" : "false");
    say(state.stoveOn ? "灶上点起一小簇火。" : "火收了。");
  }

  function toggleBoard() {
    state.boardUsed = !state.boardUsed;
    boardImg.src = state.boardUsed ? boardSrc.used : boardSrc.empty;
    boardImg.alt = state.boardUsed ? "案板上有几片西红柿和一点青菜" : "空木案板，上面放着一把刀";
    boardBtn.setAttribute("aria-pressed", state.boardUsed ? "true" : "false");
    say(state.boardUsed ? "案板上多了几片西红柿。" : "案板又净了。");
  }

  function toggleBowl() {
    state.bowlMixed = !state.bowlMixed;
    bowlImg.src = state.bowlMixed ? bowlSrc.mixed : bowlSrc.empty;
    bowlImg.alt = state.bowlMixed ? "搅拌碗里有浅黄面糊，木勺插在碗里" : "空的搅拌碗，旁边有一把木勺";
    bowlBtn.setAttribute("aria-pressed", state.bowlMixed ? "true" : "false");
    say(state.bowlMixed ? "碗里搅出一团面糊。" : "碗又空了。");
  }

  function toggleStools() {
    state.stoolsPulled = !state.stoolsPulled;
    stoolsImg.src = state.stoolsPulled ? stoolsSrc.pulled : stoolsSrc.parked;
    stoolsImg.alt = state.stoolsPulled ? "左边那把吧台椅拉开了一点" : "两把吧台椅，靠在岛台边";
    stoolsBtn.setAttribute("aria-pressed", state.stoolsPulled ? "true" : "false");
    say(state.stoolsPulled ? "左边那把椅子拉开了一点。" : "椅子又推回去了。");
  }

  function toggleCoffee() {
    state.coffeeOn = !state.coffeeOn;
    coffeeImg.src = state.coffeeOn ? coffeeSrc.on : coffeeSrc.off;
    coffeeImg.alt = state.coffeeOn ? "咖啡机亮着，接水盘上有一杯咖啡" : "咖啡角的白咖啡机，关着";
    coffeeBtn.setAttribute("aria-pressed", state.coffeeOn ? "true" : "false");
    say(state.coffeeOn ? "咖啡机亮了，杯子里慢慢满起来。" : "咖啡机又安静了。");
  }

  function bindToggle(btn, fn) {
    btn.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      fn();
    });
  }

  bindToggle(faucetBtn, toggleWater);
  bindToggle(ovenBtn, toggleOven);
  bindToggle(stoveBtn, toggleStove);
  bindToggle(boardBtn, toggleBoard);
  bindToggle(bowlBtn, toggleBowl);
  bindToggle(stoolsBtn, toggleStools);
  bindToggle(coffeeBtn, toggleCoffee);

  fridgeBtn.addEventListener("click", function (ev) {
    ev.preventDefault();
    ev.stopPropagation();
    if (state.fridgeOpen) {
      var item = pickItemFromEvent(ev, INGREDIENTS, ingredientBtns, "prop-fridge");
      if (item) {
        toggleHold(item);
        return;
      }
    }
    toggleFridge();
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
    [
      islandSrc.off, islandSrc.on,
      fridgeSrc.closed, fridgeSrc.open,
      ovenSrc.closed, ovenSrc.baking,
      stoveSrc.off, stoveSrc.on,
      boardSrc.empty, boardSrc.used,
      bowlSrc.empty, bowlSrc.mixed,
      stoolsSrc.parked, stoolsSrc.pulled,
      coffeeSrc.off, coffeeSrc.on,
      ASSETS + "shelf.jpg"
    ]
      .concat(ALL_ITEMS.map(function (it) { return it.src; }))
      .forEach(function (src) {
        var img = new Image();
        img.src = src;
      });
  }

  buildItemButtons(INGREDIENTS, ingredientLayer, ingredientBtns, "hotspot-ingredient", onFridgeItemClick);
  INGREDIENTS.forEach(function (item) {
    ingredientBtns[item.id].hidden = true;
  });
  buildItemButtons(SHELF_ITEMS, shelfLayer, shelfBtns, "hotspot-shelf", onShelfItemClick);
  preload();
  fitToView();
})();
