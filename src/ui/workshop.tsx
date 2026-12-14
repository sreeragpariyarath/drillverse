import {
  Drill,
  HeartPulse,
  Snowflake,
  Gauge,
  SteeringWheel,
  Magnet,
  Coins,
  Gem,
  ShieldCheck,
  Flame,
  Zap,
  BriefcaseMedical,
  Rocket,
  Shield,
  Radio,
  ThermometerSnowflake,
  Pickaxe,
  Skull,
  Orbit,
  MountainSnow,
  Goal,
  Wrench,
  Palette,
} from "lucide-react";
const sectors = [Pickaxe, Skull, MountainSnow, Orbit];
function Badge({ id, gear = false }: { id: number; gear?: boolean }) {
  const Mark = (
    gear
      ? [
          Drill,
          Rocket,
          Magnet,
          Shield,
          ThermometerSnowflake,
          Gem,
          Flame,
          BriefcaseMedical,
          Radio,
          Coins,
        ]
      : [
          Drill,
          HeartPulse,
          Snowflake,
          Gauge,
          SteeringWheel,
          Magnet,
          Coins,
          Gem,
          ShieldCheck,
          Flame,
          Zap,
          BriefcaseMedical,
        ]
  )[id];
  return (
    <span
      className="badge"
      style={{
        color: [
          "#ffbd35",
          "#45ff99",
          "#65ecff",
          "#ff8359",
          "#bb9aff",
          "#52deff",
        ][id % 6],
      }}
    >
      <Mark />
    </span>
  );
}
import { useState } from "react";
import type { Game } from "../engine/game";
import { cost, levels, shop, unlock } from "../engine/save";
import {
  briefs,
  worlds,
  machines,
  roles,
  stats,
  units,
  descriptions,
  modules,
  paints,
  slots,
  goals,
  finds,
} from "../engine/catalog";
import { upgrades, minerals } from "../engine/run";
import { Icon } from "./icons";

export function Shop({ game }: { game: Game }) {
  const s = game.s,
    isWorld = game.page === "worlds";
  const [part, P] = useState(-1);
  const [tab, T] = useState(0),
    [idx, I] = useState(0),
    [slot, S] = useState(1),
    [confirm, C] = useState(""),
    [group, G] = useState(0);
  const m = game.r.rig.machine,
    w = game.r.area,
    owned = s.owned.includes(m),
    rig = s.rigs[m],
    l = levels(s, m);
  const value = (next: boolean) => {
    const copy = l.slice();
    if (next) copy[idx]++;
    return +stats(copy, rig)[idx].toFixed(2) + units[idx];
  };
  const persist = () => {
    game.vault.write();
    game.r = game.preview(m, w);
    game.redraw();
  };
  const select = (id: number) => {
    C("");
    game.message = "";
    if (isWorld) game.r = game.preview(s.machine, id);
    else game.r = game.preview(id);
    game.redraw();
  };
  const buy = (kind: keyof typeof shop, i: number) => {
    const price = shop[kind][i],
      id = kind + i,
      missing = price - s.ore;
    return (
      <button
        disabled={missing > 0}
        className="purchase"
        onClick={(e) => {
          if (e.detail > 1) return;
          if (confirm !== id) return C(id);
          if (unlock(s, kind, i)) {
            C("");
            game.sound.play("buy");
            game.message = "Unlocked";
            persist();
          }
        }}
      >
        {missing > 0
          ? "Need " + missing.toLocaleString() + " more Gold"
          : (confirm === id ? "Confirm" : "Unlock") +
            " · " +
            price.toLocaleString() +
            " Gold"}
      </button>
    );
  };
  const [a, b, c] = cost(idx, l[idx], m);
  const equipped = rig.gear[slot];
  const compatible = modules
    .map((_, i) => i)
    .filter((i) => modules[i][1] === (slot === 2 ? 1 : slot));
  const selectedPart = compatible.includes(part)
    ? part
    : equipped >= 0
      ? equipped
      : compatible[0];
  const groups = [
    [0, 3, 4],
    [1, 2, 11],
    [5, 6, 7],
    [8, 9, 10],
  ];
  const price = [a + " Gold", b ? b + " Gems" : "", c ? c + " Cores" : ""]
    .filter(Boolean)
    .join(" · ");
  const active = owned && m === s.machine;
  return (
    <div className={"shop " + (isWorld ? "map" : "")}>
      <header>
        <button onClick={() => game.show("ready")}>‹ Home</button>
        <h1>{isWorld ? "Worlds" : "Workshop"}</h1>
        <div className="wallet">
          <Icon name="ore" />
          {s.ore.toLocaleString()} Gold <Icon name="gems" />
          {s.gems} Gems <span>◆ {s.cores} Power Cores</span>
        </div>
      </header>
      <div
        className="showroom"
        onPointerDown={(e) => {
          if (!isWorld) e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (game.scene && e.currentTarget.hasPointerCapture(e.pointerId))
            game.scene.angle += e.movementX * 0.012;
        }}
      >
        <div className="name">
          <small>
            {isWorld
              ? "Sector 0" + (w + 1)
              : "Machine 0" + (m + 1) + "   /   Drag to rotate"}
          </small>
          <h1>{isWorld ? worlds[w] : machines[m]}</h1>
        </div>
        {!isWorld && (
          <div className="turn">
            <button
              aria-label="Rotate left"
              onClick={() => {
                if (game.scene) game.scene.angle -= 0.5;
              }}
            >
              ↶
            </button>
            <button
              aria-label="Rotate right"
              onClick={() => {
                if (game.scene) game.scene.angle += 0.5;
              }}
            >
              ↷
            </button>
          </div>
        )}
      </div>
      <div className="console" key={[m, w, tab, slot].join("-")}>
        <div className="options">
          {(isWorld ? worlds : machines).map((name, i) => (
            <button
              key={name}
              aria-pressed={i === (isWorld ? w : m)}
              onClick={() => select(i)}
            >
              {isWorld && <Sector i={i} />} {name}
            </button>
          ))}
        </div>
        <p>{isWorld ? briefs[w] : roles[m]}</p>
        {isWorld ? (
          <>
            <h2>Best depth · {s.records[w]} m</h2>
            {s.worlds.includes(w) ? (
              <button
                className="primary"
                onClick={() => {
                  s.area = w;
                  persist();
                  game.show("ready");
                }}
              >
                {s.area === w ? "Selected" : "Select"} · {worlds[w]}
              </button>
            ) : (
              buy("area", w)
            )}
            <button onClick={() => game.show("collection")}>
              Missions & discoveries
            </button>
            <button onClick={() => game.show("garage")}>Workshop</button>
          </>
        ) : !owned ? (
          buy("machine", m)
        ) : !active ? (
          <button
            className="primary"
            onClick={() => {
              s.machine = m;
              persist();
            }}
          >
            Select {machines[m]}
          </button>
        ) : (
          <>
            <nav>
              {["Upgrades", "Equipment", "Paint"].map((k, i) => (
                <button
                  key={k}
                  aria-pressed={tab === i}
                  onClick={() => {
                    T(i);
                    P(-1);
                    C("");
                    game.message = "";
                  }}
                >
                  {i === 0 ? <Wrench /> : i === 1 ? <Drill /> : <Palette />} {k}
                </button>
              ))}
            </nav>
            {tab === 0 ? (
              <>
                <nav>
                  {["Power", "Survival", "Collection", "Abilities"].map(
                    (k, i) => (
                      <button
                        key={k}
                        aria-pressed={group === i}
                        onClick={() => {
                          G(i);
                          I(groups[i][0]);
                          game.message = "";
                        }}
                      >
                        {k}
                      </button>
                    ),
                  )}
                </nav>
                <div className="cards">
                  {groups[group].map((i) => (
                    <button
                      key={i}
                      aria-pressed={i === idx}
                      onClick={() => {
                        I(i);
                        game.message = "";
                      }}
                    >
                      <Badge id={i} />
                      {upgrades[i]}
                      <small>Lv. {l[i] + 1}</small>
                    </button>
                  ))}
                </div>
                <p>{descriptions[idx]}</p>
                <div className="delta">
                  {value(false)}{" "}
                  {l[idx] < 10 && (
                    <>
                      {" "}
                      → <b>{value(true)}</b>
                    </>
                  )}
                </div>
                <button
                  className="purchase upgrade"
                  disabled={
                    l[idx] >= 10 || s.ore < a || s.gems < b || s.cores < c
                  }
                  onClick={(e) => {
                    if (e.detail < 2) game.purchase(idx, l[idx]);
                  }}
                >
                  {l[idx] >= 10 ? "Max level" : "Upgrade · " + price}
                </button>
              </>
            ) : tab === 1 ? (
              <>
                <nav>
                  {slots.map((name, i) => (
                    <button
                      key={name}
                      aria-pressed={i === slot}
                      onClick={() => {
                        S(i);
                        P(-1);
                        C("");
                      }}
                    >
                      {name}
                    </button>
                  ))}
                </nav>
                <div className="kit">
                  <div className="rack">
                    {compatible.map((id) => (
                      <button
                        key={id}
                        aria-label={modules[id][0]}
                        title={modules[id][0]}
                        aria-pressed={selectedPart === id}
                        onClick={() => {
                          P(id);
                          C("");
                          game.message = "";
                        }}
                      >
                        <Badge gear id={id} />
                        {equipped === id && <b>✓</b>}
                      </button>
                    ))}
                  </div>
                  {modules.map(
                    ([name, , , desc], i) =>
                      i === selectedPart && (
                        <div className="module" key={name}>
                          <Badge gear id={i} />
                          <div>
                            <b>{name}</b>
                            <p>{desc}</p>
                          </div>
                          {s.parts.includes(i) ? (
                            <button
                              onClick={() => {
                                const other = rig.gear.indexOf(i);
                                if (other >= 0) rig.gear[other] = -1;
                                rig.gear[slot] = equipped === i ? -1 : i;
                                persist();
                              }}
                            >
                              {equipped === i
                                ? "Remove"
                                : rig.gear.includes(i)
                                  ? "Move here"
                                  : "Equip"}
                            </button>
                          ) : (
                            buy("parts", i)
                          )}
                        </div>
                      ),
                  )}
                </div>
              </>
            ) : (
              <>
                {(["paint", "light"] as const).map((k) => (
                  <div key={k}>
                    <h3>{k === "paint" ? "Armour" : "Reactor & shield"}</h3>
                    <div className="swatches">
                      {paints.map((color, i) => (
                        <button
                          key={color}
                          style={{ background: color }}
                          aria-label={k + " " + color}
                          aria-pressed={rig[k] === i}
                          onClick={() => {
                            rig[k] = i;
                            persist();
                          }}
                        >
                          {rig[k] === i ? "✓" : ""}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </>
            )}
          </>
        )}
        <small role="status">{game.message}</small>
      </div>
      {!isWorld && (
        <footer>
          <button onClick={() => game.show("worlds")}>Worlds</button>
          <button className="primary" onClick={() => game.start()}>
            Dig with {machines[s.machine]} »
          </button>
          <button onClick={() => game.show("collection")}>Missions</button>
        </footer>
      )}
    </div>
  );
}
function Sector({ i }: { i: number }) {
  const Mark = sectors[i];
  return <Mark aria-hidden />;
}
export function Journal({ game }: { game: Game }) {
  const [book, B] = useState(false);
  const [w, W] = useState(game.s.area),
    s = game.s;
  return (
    <>
      <h1>Field journal</h1>
      <nav>
        {worlds.map((n, i) => (
          <button
            key={n}
            aria-pressed={w === i}
            onClick={() => {
              W(i);
              B(i === 3);
            }}
          >
            {n}
          </button>
        ))}
      </nav>
      <nav>
        {w !== 3 && (
          <button aria-pressed={!book} onClick={() => B(false)}>
            <Goal /> Missions
          </button>
        )}
        <button aria-pressed={book || w === 3} onClick={() => B(true)}>
          <Gem /> Discoveries
        </button>
      </nav>
      <small>
        Best {s.records[w]} m{" "}
        {book || w === 3 ? "" : " · Earn 5 Gems per goal in one run"}
      </small>
      <div className="logbook">
        {book || w === 3
          ? (w === 3 ? minerals : finds.slice(w * 10, w * 10 + 10)).map(
              (name, i) => {
                const found =
                  w === 3
                    ? s.found.includes(i)
                    : s.discoveries.includes(w * 10 + i);
                return (
                  <div key={i} className={found ? "done" : ""}>
                    <Gem />
                    {found ? name : "Unknown"}
                  </div>
                );
              },
            )
          : goals.map(([k, n], i) => {
              const done = s.missions.includes(w * 10 + i);
              return (
                <div key={i} className={done ? "done" : ""}>
                  <Goal />
                  {k} {n}
                  <b>{done ? "✓" : "+5 ♦"}</b>
                </div>
              );
            })}
      </div>
      <button onClick={() => game.start(true)}>
        Daily challenge · Pioneer ·{" "}
        {s.daily === new Date().toISOString().slice(0, 10) ? s.score : 0} m
      </button>
      <button onClick={() => game.back()}>Back</button>
    </>
  );
}
