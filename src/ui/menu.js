import {
  contracts,
  periods,
  masteryTargets,
  finishNames,
} from "../engine/contracts";
import css from "./forge.css?inline";
import { showRig } from "./viewer";
import { buy, levels, unlock } from "../engine/save";
import { mount, prices, starter } from "../engine/catalog";
import { minerals } from "../engine/run";
import {
  worlds,
  briefs,
  worldPrices,
  modules,
  slots,
  paints,
  specialties,
  machines,
  roles,
  stats,
  descriptions,
  units,
  goals,
  finds,
} from "../engine/catalog";
import { upgrades } from "../engine/run";
import { cost } from "../engine/save";

export function display(root, game) {
  const s = game.s,
    main = document.createElement("main"),
    style = document.createElement("style");
  style.textContent = css;
  root.replaceChildren(style, main);
  const families = [
    [0, 3, 4],
    [1, 2, 11],
    [5, 6, 7],
    [8, 9, 10],
  ];
  let finish = 0,
    family = 0,
    page = { ready: 0, garage: 1, worlds: 4, collection: s.area === 3 ? 6 : 5 }[
      game.page
    ],
    w = s.area,
    m = s.machine,
    u = 0,
    slot = 1,
    part = 2,
    book = s.area,
    confirm = "",
    flash = "";
  const cash = [s.ore, s.gems, s.cores],
    owned = s.worlds,
    bought = s.parts,
    records = s.records,
    hues = ["#ffc13b", "#ce7bff", "#54eeff", "#39ffbf"];
  function state() {
    const r = s.rigs[m];
    return {
      levels: levels(s, m),
      parts: r.gear,
      colors: [r.paint, r.light, r.shield, r.trail],
    };
  }
  const icon = (i) =>
    '<i aria-hidden="true" class="art" style="background-position:' +
    (i % 5) * 25 +
    "% " +
    Math.floor(i / 5) * 25 +
    '%"></i>';
  const photo = (i) => '<div class="photo p' + i + '"></div>';
  const btn = (key, label, cl = "", off = false) =>
    '<button type="button" data-do="' +
    key +
    '" class="' +
    cl +
    '" ' +
    (off ? "disabled" : "") +
    ">" +
    label +
    "</button>";
  const num = (n) => n.toLocaleString("en-US");
  const money = (v) =>
    v
      .map((n, i) =>
        n >= 0 ? "<span>" + icon(22 + i) + num(n) + "</span>" : "",
      )
      .join("");
  const wallet = () => '<div class="wallet">' + money(cash) + "</div>";
  const tabs = (list, on, kind) =>
    '<div class="tabs">' +
    list
      .map((n, i) =>
        btn(kind + (i + (kind === "page" ? 1 : 0)), n, on === i ? "on" : ""),
      )
      .join("") +
    "</div>";
  const logo =
    '<div class="logo"><span>DRILL</span><strong>VERSE</strong></div>';

  const band = (value) =>
    '<div class="bar"><div style="width:' + value + '%"></div></div>';
  function header(title) {
    return (
      "<header>" +
      btn("page0", "‹", "back") +
      "<h1>" +
      title +
      "</h1>" +
      wallet() +
      "</header>"
    );
  }
  function home() {
    return (
      '<div class="splash"></div><header><div class="badge">◆ &nbsp; BEST &nbsp; ' +
      records[w] +
      " M</div>" +
      btn("daily", "Daily dive") +
      wallet() +
      btn("settings", "Settings") +
      '</header><div class="hub">' +
      logo +
      '<div class="hero"></div><div class="actions launch">' +
      btn("page4", "‹ " + machines[m] + " • " + worlds[w] + " ›", "worldpick") +
      btn("start", "Start digging &nbsp; »", "gold start") +
      '<div class="shortcuts">' +
      btn("garage", icon(0) + "Workshop") +
      btn("page4", icon(7) + "Worlds") +
      btn("page5", icon(24) + "Missions") +
      "</div></div></div>"
    );
  }
  const pad = (x) => String(x).padStart(2, "0");
  const measure = (r, next) => {
    const l = r.levels.slice();
    if (next) l[u]++;
    return +stats(l, { machine: m, gear: r.parts })[u].toFixed(2) + units[u];
  };
  function upgradesPanel(r) {
    const lv = r.levels[u],
      price = cost(u, lv, m),
      missing = price.some((n, i) => n > cash[i]);
    return (
      tabs(["Drilling", "Survival", "Resources", "Abilities"], family, "set") +
      '<div class="matrix">' +
      upgrades
        .map((n, i) =>
          !families[family].includes(i)
            ? ""
            : btn(
                "up" + i,
                icon(i) +
                  "<span>" +
                  n +
                  "</span><em>" +
                  (r.levels[i] === 10 ? "MAX" : "Lv " + (r.levels[i] + 1)) +
                  "</em>",
                u === i ? "on" : "",
              ),
        )
        .join("") +
      '</div><div class="detail"><div><h2>' +
      upgrades[u] +
      "</h2><p>" +
      descriptions[u] +
      '</p></div><div class="delta">' +
      measure(r, false) +
      (lv < 10 ? " → <b>" + measure(r, true) + "</b>" : "") +
      "</div></div>" +
      btn(
        "buy",
        lv === 10
          ? "Max level"
          : missing
            ? "Need " + money(price.map((n, i) => Math.max(0, n - cash[i])))
            : "Upgrade " + money(price.map((x) => x || -1)),
        "gold upgrade",
        missing || lv >= 10,
      )
    );
  }
  function equipment(r) {
    const [name, , price, effect] = modules[part] || [
        "Empty slot",
        0,
        0,
        "Choose a part to preview it",
      ],
      installed = r.parts[slot] === part,
      paid = bought.includes(part);
    return (
      '<div class="parts">' +
      modules
        .map(([n, t], i) =>
          t !== (slot === 2 ? 1 : slot)
            ? ""
            : btn(
                "part" + i,
                icon(i + 12) +
                  "<span>" +
                  n +
                  "</span><em>" +
                  (r.parts.includes(i)
                    ? "Fitted"
                    : bought.includes(i)
                      ? "Owned"
                      : num(modules[i][2]) + " Gold") +
                  "</em>",
                part === i ? "on" : "",
              ),
        )
        .join("") +
      '</div><div class="detail"><div><h2>' +
      name +
      "</h2><p>" +
      effect +
      "</p></div><small>" +
      (!installed && r.parts[slot] >= 0
        ? "Replaces " + modules[r.parts[slot]][0]
        : installed
          ? "Installed"
          : "Preview") +
      "</small></div>" +
      btn(
        "equip",
        part < 0
          ? "Select equipment"
          : installed
            ? "Remove"
            : paid
              ? r.parts.includes(part)
                ? "Move here"
                : "Equip"
              : cash[0] < price
                ? "Need " + (price - cash[0]) + " more Gold"
                : (confirm === "equip" ? "Confirm" : "Buy & equip") +
                  money([price]),
        "gold",
        part < 0 || (!paid && cash[0] < price),
      )
    );
  }
  function paint(r) {
    return (
      tabs(["Body", "Reactor", "Shield", "Trail"], finish, "color") +
      '<div class="palette"><div><div>' +
      [...paints.slice(0, 9), paints[9 + finish]]
        .map((p, i) =>
          btn(
            "paint" + finish + i,
            '<b aria-label="' +
              p +
              '" style="background:' +
              p +
              '">' +
              (i === 9 && s.mastery[m] < masteryTargets[finish]
                ? "★"
                : r.colors[finish] === (i === 9 ? i + finish : i)
                  ? "✓"
                  : "") +
              "</b>",
            r.colors[finish] === (i === 9 ? i + finish : i) ? "on" : "",
            i === 9 && s.mastery[m] < masteryTargets[finish],
          ),
        )
        .join("") +
      '</div></div></div><div class="detail"><h2>' +
      ["Body paint", "Reactor", "Energy shield", "Exhaust trail"][finish] +
      "</h2><small>★ " +
      finishNames[finish] +
      " · " +
      (s.mastery[m] >= masteryTargets[finish]
        ? "Unlocked"
        : num(s.mastery[m]) + " / " + num(masteryTargets[finish]) + " m") +
      "</small></div>" +
      btn("default", "Reset paint")
    );
  }
  function mounts(r) {
    return (
      '<div class="mounts">' +
      slots
        .map((s, i) =>
          btn(
            "slot" + i,
            "<b>" +
              (r.parts[i] < 0 ? "+" : icon(r.parts[i] + 12)) +
              "</b>" +
              s +
              "<i></i>",
            "mount m" + i + (slot === i ? " live" : ""),
          ),
        )
        .join("") +
      "</div>"
    );
  }
  function shop(r) {
    return (
      header("Workshop") +
      '<div class="bench"><div class="floor"><div class="rigName">' +
      btn("prev", "‹") +
      "<h2>" +
      machines[m] +
      "</h2>" +
      btn("next", "›") +
      '</div><div id="model"></div>' +
      (page === 2 && m === s.machine ? mounts(r) : "") +
      '<div class="readout">' +
      (flash || specialties[m][0] + " · ↔ Rotate") +
      '</div></div><div class="tray">' +
      tabs(["Upgrades", "Equipment", "Paint"], page - 1, "page") +
      '<div class="rack">' +
      (m !== s.machine
        ? '<div class="detail">' +
          roles[m] +
          "<br>" +
          specialties[m][1] +
          "</div>" +
          btn(
            "machine",
            s.owned.includes(m)
              ? "Select " + machines[m]
              : (confirm ? "Confirm" : "Unlock") + money([prices[m]]),
            "gold",
            !s.owned.includes(m) && cash[0] < prices[m],
          )
        : page === 1
          ? upgradesPanel(r)
          : page === 2
            ? equipment(r)
            : paint(r)) +
      "</div></div></div>"
    );
  }
  function map() {
    const recommendation =
      w === 3
        ? "<small>All machines welcome</small>"
        : btn(
            "specialist",
            "<span>Recommended · " +
              machines[w] +
              "</span><b>" +
              (s.machine === w
                ? "✓ Equipped"
                : s.owned.includes(w)
                  ? "Equip ›"
                  : confirm === "specialist"
                    ? "Confirm · " + money([prices[w]])
                    : "Unlock · " + money([prices[w]])) +
              "</b>",
            "specialty",
            s.machine === w || (!s.owned.includes(w) && s.ore < prices[w]),
          );

    return (
      header("Worlds") +
      '<div class="map"><div><h1>' +
      worlds[w] +
      "</h1><p>" +
      (w === 3
        ? briefs[w]
        : s.machine === w
          ? "Home advantage · " + specialties[w][1]
          : machines[s.machine] + " · Slower drilling & higher heat") +
      "</p>" +
      recommendation +
      '</div><div class="gallery">' +
      worlds
        .map((n, i) =>
          btn(
            "world" + i,
            photo(i) +
              "<small>0" +
              (i + 1) +
              '</small><div class="caption"><h2>' +
              n +
              "</h2><span>" +
              (!owned.includes(i)
                ? money([worldPrices[i]]) + " Gold"
                : "Best " + records[i] + " m") +
              "</span></div>",
            "planet p" + i + (w === i ? " on" : ""),
          ),
        )
        .join("") +
      "</div>" +
      btn(
        "select",
        owned.includes(w)
          ? "Select " + worlds[w] + " »"
          : cash[0] < worldPrices[w]
            ? "Need " + num(worldPrices[w] - cash[0]) + " more Gold"
            : (confirm === "select" ? "Confirm" : "Unlock") +
              money([worldPrices[w]]),
        "gold",
        !owned.includes(w) && cash[0] < worldPrices[w],
      ) +
      "</div>"
    );
  }
  function journal() {
    const nav =
      header("Field journal") +
      '<div class="journal">' +
      tabs(["Missions", "Discoveries", "Contracts"], page - 5, "page")
        .replace("page1", "page5")
        .replace("page2", "page6")
        .replace("page3", "page7");
    if (page === 7) {
      return (
        nav +
        '<div class="contract-grid">' +
        periods
          .map(
            (period) =>
              "<div><h2>" +
              (period === "day" ? "Daily" : "Weekly") +
              "</h2><small>Resets " +
              (period === "week" ? "Monday " : "") +
              "00:00 UTC</small>" +
              contracts(period, s[period])
                .map(
                  (c) =>
                    '<div class="goal">' +
                    icon(
                      c.metric === "gems"
                        ? 23
                        : c.metric === "ore"
                          ? 22
                          : c.metric === "combo"
                            ? 9
                            : 0,
                    ) +
                    "<div><strong>" +
                    c.title +
                    "</strong>" +
                    band((c.value / c.target) * 100) +
                    "<span>" +
                    (c.value >= c.target
                      ? "✓ Collected"
                      : num(c.value) + " / " + num(c.target)) +
                    "</span></div>" +
                    money([-1, c.gems]) +
                    "</div>",
                )
                .join("") +
              "</div>",
          )
          .join("") +
        "</div><p>All dives count. Rewards are added automatically when a dive ends.</p></div>"
      );
    }
    const best = s.progress.slice(book * 10, book * 10 + 10),
      done = goals.filter((g, i) => best[i] >= g[1]).length;
    const tiles = goals
      .map(
        ([kind, target], i) =>
          '<div class="goal">' +
          icon([0, 0, 0, 22, 22, 23, 23, 9, 9, 20][i]) +
          "<div><strong>" +
          [
            "Reach 250 m",
            "Reach 500 m",
            "Reach 1,000 m",
            "Mine 500 Gold",
            "Mine 1,500 Gold",
            "Get 25 Gems",
            "Get 75 Gems",
            "Combo ×10",
            "Combo ×25",
            "Break 300 blocks",
          ][i] +
          "</strong>" +
          band(Math.min(100, (best[i] / target) * 100)) +
          "<span>" +
          (target <= best[i] ? "✓ Collected" : best[i] + " / " + target) +
          "</span></div>" +
          money([0, 5]) +
          "</div>",
      )
      .join("");
    const all = book === 3 ? minerals : finds.slice(book * 10, book * 10 + 10),
      known = (i) =>
        book === 3
          ? s.found.includes(i)
          : s.discoveries.includes(book * 10 + i);
    const gallery = all
      .map(
        (name, i) =>
          '<div class="stone ' +
          (!known(i) ? "unknown" : "") +
          '"><div style="filter:hue-rotate(' +
          i * 57 +
          'deg)">' +
          icon([7, 23, 22][i % 3]) +
          "</div>" +
          (known(i) ? name : "???") +
          "</div>",
      )
      .join("");
    return (
      nav +
      '<div class="bookhead">' +
      btn("past", "‹") +
      "<div><small>" +
      (page === 5
        ? done + "/10 goals • Earn 5 Gems each"
        : all.filter((_, i) => known(i)).length +
          " / " +
          all.length +
          " minerals found") +
      "</small><h2>" +
      worlds[book] +
      "</h2></div>" +
      btn("future", "›") +
      '</div><div class="' +
      (page === 5 ? "missions" : "minerals") +
      '">' +
      (page === 5 ? tiles : gallery) +
      "</div><p>" +
      (page === 5
        ? "Your best single run for each goal. Rewards bank automatically."
        : "Break rare deposits to discover more minerals.") +
      "</p></div>"
    );
  }

  function render() {
    cash.splice(0, 3, s.ore, s.gems, s.cores);
    const r = state(),
      parts = r.parts.slice();
    const focused = root.activeElement?.dataset.do;
    main.className = "scene" + page;
    main.style.setProperty("--tone", hues[w]);
    main.innerHTML =
      page === 0
        ? home()
        : page <= 3
          ? shop(r)
          : page === 4
            ? map()
            : journal();
    if (page === 2 && part >= 0 && m === s.machine) {
      if (parts.includes(part)) parts[parts.indexOf(part)] = -1;
      parts[slot] = part;
    }
    const host = main.querySelector("#model");
    if (host)
      showRig(
        host,
        m,
        parts,
        ...r.colors.slice(0, 2),
        page === 0,
        r.colors[3],
        page === 3 ? finish : -1,
        r.colors[2],
      );
    if (focused)
      main
        .querySelector('[data-do="' + focused + '"]')
        ?.focus({ preventScroll: true });
  }
  function act(k) {
    const n = Number(k.match(/\d+$/)?.[0]),
      r = s.rigs[m];
    flash = "";
    if (k !== confirm) confirm = "";
    if (k === "start" || k === "daily") return game.start(k === "daily");
    if (k === "settings") {
      game.prior = "ready";
      return game.show("settings");
    }
    if (k === "garage") return game.show("garage");
    if (k === "page0") return game.back();
    if (k === "page4") return game.show("worlds");
    if (k === "page5" && page === 0) return game.show("collection");
    if (k.startsWith("page")) {
      page = n;
      if (page === 5 && book === 3) book = 0;
    }
    if (k === "prev" || k === "next") m = (m + (k === "prev" ? 2 : 1)) % 3;
    if (k.startsWith("set")) {
      family = n;
      u = families[family][0];
    }
    if (k.startsWith("color")) finish = n;
    if (k.startsWith("up")) u = n;
    if (k.startsWith("world")) w = n;
    if (k === "past" || k === "future") {
      const total = page === 5 ? 3 : 4;
      book = (book + (k === "past" ? total - 1 : 1)) % total;
    }
    if (k.startsWith("slot")) {
      slot = n;
      part =
        r.gear[slot] === -1
          ? modules.findIndex((x) => x[1] === (slot === 2 ? 1 : slot))
          : r.gear[slot];
    }
    if (k.startsWith("part")) part = n;
    let changed = false;
    if (k === "specialist" && w < 3 && w !== s.machine) {
      if (!s.owned.includes(w)) {
        if (confirm !== k) {
          confirm = k;
          return render();
        }
        if (!unlock(s, "machine", w)) return;
      }
      m = s.machine = w;
      changed = true;
    }
    if (k === "machine" || k === "select") {
      const area = k === "select",
        id = area ? w : m;
      if (!(area ? owned : s.owned).includes(id)) {
        if (confirm !== k) {
          confirm = k;
          return render();
        }
        if (!unlock(s, area ? "area" : "machine", id)) return;
      }
      if (area) {
        s.area = w;
        game.vault.write();
        return game.show("ready");
      }
      s.machine = m;
      changed = true;
    }
    if (m === s.machine) {
      if (k === "buy") {
        changed = buy(s, u, levels(s)[u]);
        flash = upgrades[u] + " upgraded";
      }
      if (k === "equip" && part >= 0) {
        if (!bought.includes(part)) {
          if (!confirm) {
            confirm = k;
            return render();
          }
          if (!unlock(s, "parts", part)) return;
        }
        const remove = r.gear[slot] === part;
        changed = mount(r, slot, part);
        flash = remove ? "Removed" : "Equipped";
        if (remove) part = -1;
      }
      if (k.startsWith("paint")) {
        if (n % 10 === 9 && s.mastery[m] < masteryTargets[finish]) return;
        r[["paint", "light", "shield", "trail"][finish]] =
          n % 10 === 9 ? 9 + finish : n % 10;
        changed = true;
      }
      if (k === "default") {
        Object.assign(r, starter(m), { gear: r.gear });
        changed = true;
      }
    }
    if (changed) {
      confirm = "";
      game.vault.write();
      game.sound.play("buy");
    }
    render();
  }
  main.onclick = (e) => {
    const b = e.target.closest("button");
    if (b && !b.disabled && e.detail < 2) act(b.dataset.do);
  };
  render();
}
