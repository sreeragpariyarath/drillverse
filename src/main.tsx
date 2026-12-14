import { basicLaunch } from "./engine/platform";
import { masteryTargets, finishNames } from "./engine/contracts";
import { bonuses } from "./rendering/bonuses";
import { guidance } from "./ui/guidance";
import { display } from "./ui/menu.js";
import { machines, worlds, finds, worldPrices, prices } from "./engine/catalog";
import React, { useLayoutEffect, useReducer } from "react";
import { createRoot } from "react-dom/client";
import { Game } from "./engine/game";
import {
  abilities,
  cooldowns,
  upgrades,
  drills,
  tier,
  perks,
  perkIcons,
  minerals,
} from "./engine/run";
import { zones } from "./engine/world";
import { cost } from "./engine/save";
import { Icon, Logo } from "./ui/icons";
import "./ui/style.css";
const game = new Game(await basicLaunch());
const num = (n: number) =>
  n < 10000
    ? String(n)
    : Intl.NumberFormat("en", { notation: "compact" }).format(n);
function Loot({
  ore,
  gems,
  cores,
}: {
  ore: number;
  gems: number;
  cores?: number;
}) {
  return (
    <div className="loot">
      <Icon name="ore" />
      <b>
        {num(ore)}
        <small> Gold</small>
      </b>
      <Icon name="gems" />
      <b>
        {num(gems)}
        <small> Gems</small>
      </b>
      {cores !== undefined && <b className="core">◆ {cores} Power Cores</b>}
    </div>
  );
}
function Hud() {
  const { r, s, page } = game,
    gained = r.acquired && r.time < r.acquired.until ? r.acquired.id : null,
    tip = guidance(r, s.runs === 0, navigator.maxTouchPoints > 0),
    ready = page === "ready",
    hp = Math.ceil((100 * r.hull) / r.max);
  return (
    <>
      <div className="shade" />
      <Logo />
      <div className="depth">
        <small>{r.area === 3 ? zones[r.zone] : worlds[r.area]}</small>
        <strong>
          {r.depth}
          <em> m</em>
        </strong>
        <small>Best {r.daily ? s.score : s.records[r.area]} m</small>
      </div>
      <div className="status">
        <div className="plate bars">
          <div>
            Health <b>{hp}%</b>
            <i>
              <u style={{ width: hp + "%" }} />
            </i>
          </div>
          <div>
            Temperature <b>{Math.floor(r.heat)}%</b>
            <i>
              <u style={{ width: r.heat + "%" }} />
            </i>
          </div>
        </div>
        <div className="plate wallet-hud">
          {!ready && r.has(5) > 0 && (
            <div className="gem-rate" aria-label="Double Gems active">
              ×2{r.time < r.gemUntil && <span>+{r.gemGain} Gems</span>}
            </div>
          )}
          <Loot ore={ready ? s.ore : r.ore} gems={ready ? s.gems : r.gems} />
        </div>
        <button
          className="plate control"
          aria-label={ready ? "Settings" : "Pause"}
          onPointerDown={(e) => {
            if (!ready && e.pointerType === "touch") {
              e.preventDefault();
              game.pause();
            }
          }}
          onClick={() => {
            if (ready) {
              game.prior = page;
              game.show("settings");
            } else game.pause();
          }}
        >
          <Icon name={ready ? "settings" : "pause"} />
        </button>
      </div>
      {ready ? (
        <div className="launch">
          <div className="hint">
            {machines[s.machine]} · {worlds[s.area]}
          </div>
          <button className="primary" onClick={() => game.start()}>
            Start digging <span>»</span>
          </button>
          <div className="row">
            <button onClick={() => game.show("garage")}>Workshop</button>
            <button onClick={() => game.show("worlds")}>Worlds</button>
          </div>
        </div>
      ) : (
        <>
          {gained !== null && (
            <div
              key={gained}
              style={{ borderColor: bonuses[gained][1] }}
              className="pickup-confirm"
              role="status"
            >
              {gained === 5 && <Icon name="gems" />}
              <div>
                <strong style={{ color: bonuses[gained][1] }}>
                  ✓ {perks[gained]}
                </strong>
                <small>{bonuses[gained][2]}</small>
              </div>
            </div>
          )}
          {hp < 20 && <div className="danger" />}
          {r.combo > 1 && (
            <div className="combo">
              Combo ×{r.combo}
              {r.gainTime > 0 && <div>+{r.gain} Gold</div>}
            </div>
          )}
          {tip.text && <div className="notice">{tip.text}</div>}
          <button
            className="frenzy"
            disabled={r.charge < 100}
            onPointerDown={(e) => {
              if (e.pointerType === "touch") {
                e.preventDefault();
                r.unleash();
                game.redraw();
              }
            }}
            onClick={() => r.unleash()}
          >
            {r.frenzy
              ? "Boost active " + Math.ceil(r.frenzy) + "s"
              : r.charge === 100
                ? navigator.maxTouchPoints
                  ? "Tap Super Drill"
                  : "Super Drill ready · Tap / Space"
                : "Super Drill charge " + r.charge + "%"}
            <span
              style={{ width: (r.frenzy ? r.frenzy * 12.5 : r.charge) + "%" }}
            />
          </button>
          <div className="powers">
            {abilities.map((k, i) => (
              <button
                aria-label={i === 1 ? "Turbo" : k}
                title={i === 1 ? "Turbo" : k}
                key={k}
                className={
                  k +
                  (r.active[i] ? " active" : "") +
                  (tip.ability === i ? " coach" : "")
                }
                disabled={
                  r.cd[i] > 0 || r.active[i] > 0 || (i === 2 && r.shieldGap > 0)
                }
                onPointerDown={(e) => {
                  if (e.pointerType === "touch") {
                    r.use(i);
                    game.redraw();
                  }
                }}
                onClick={() => {
                  r.use(i);
                  game.redraw();
                }}
              >
                <Icon name={k} />
                {(r.cd[i] > 0 ||
                  r.active[i] > 0 ||
                  (i === 2 && r.shieldGap > 0)) && (
                  <span
                    style={{
                      background:
                        "conic-gradient(#0c0d26bb " +
                        (r.cd[i] / cooldowns[i]) * 360 +
                        "deg,transparent 0)",
                    }}
                  >
                    {Math.ceil(
                      r.active[i] ||
                        Math.max(r.cd[i], i === 2 ? r.shieldGap : 0),
                    )}
                    s
                  </span>
                )}
                <kbd>{"QER"[i]}</kbd>
                <small>{i === 1 ? "Turbo" : k}</small>
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}
function Debrief() {
  const { r, s, summary, previousBest } = game;
  const xp = s.mastery[r.rig.machine];
  const milestone = masteryTargets.findIndex((t) => t > xp);
  const next = [1, 2]
    .flatMap((i) => [
      ...(!s.worlds.includes(i)
        ? [{ name: worlds[i], cost: worldPrices[i] }]
        : []),
      ...(!s.owned.includes(i) ? [{ name: machines[i], cost: prices[i] }] : []),
    ])
    .sort((a, b) => a.cost - b.cost)[0];
  const bonus = summary.totals[1] - r.gems;
  return (
    <div className="debrief">
      <div className="stats">
        <span>
          Best combo<b>×{r.bestCombo}</b>
        </span>
        <span>
          Dodges<b>{r.dodges}</b>
        </span>
        <span>
          Blocks<b>{r.blocks}</b>
        </span>
        <span>
          Prior best<b>{previousBest} m</b>
        </span>
      </div>
      <div className="loss">
        Damage taken · Terrain {Math.round(r.losses[0])} · Enemies{" "}
        {Math.round(r.losses[1])} · Wear {Math.round(r.losses[2])}
      </div>
      {bonus > 0 && <small>Includes {bonus} mission & contract Gems</small>}
      {next && (
        <div className="unlock">
          <strong>{next.name}</strong>
          <span>
            {s.ore >= next.cost
              ? "Ready to unlock"
              : (next.cost - s.ore).toLocaleString("en-US") + " Gold left"}
          </span>
          <progress value={Math.min(next.cost, s.ore)} max={next.cost} />
        </div>
      )}
      <div className="mastery">
        ★ {machines[r.rig.machine]} ·{" "}
        {milestone < 0
          ? "Mastered"
          : finishNames[milestone] +
            " in " +
            (masteryTargets[milestone] - xp) +
            " m"}
      </div>
      {masteryTargets.map((t, i) =>
        xp >= t && xp - r.depth < t ? (
          <small key={i}>{finishNames[i]} unlocked · Workshop → Paint</small>
        ) : null,
      )}
    </div>
  );
}
function Panel() {
  const { page, s, r } = game,
    o = s.settings;
  const settings = () => {
    game.prior = page;
    game.show("settings");
  };
  const start = (
    <button className="primary" onClick={() => game.start(Boolean(r.daily))}>
      {r.daily ? "Retry daily dive »" : "Dig again »"}
    </button>
  );
  const back = <button onClick={() => game.back()}>Back</button>;
  const date = new Date().toISOString().slice(0, 10);
  return (
    <div className="overlay">
      <section role="dialog" aria-label={page} className={page}>
        {page === "pause" ? (
          <>
            <small>
              {r.area === 3 ? zones[r.zone] : worlds[r.area]} · {r.depth} m
            </small>
            <h1>Paused</h1>
            <Loot ore={r.ore} gems={r.gems} cores={r.cores} />
            <div className="bonus-log">
              <header>
                Active bonuses{" "}
                <b>
                  {
                    [...r.powers].filter(
                      (i) =>
                        i !== 7 &&
                        !(i === 20 && r.emergency) &&
                        !(i === 21 && r.repaired),
                    ).length
                  }
                </b>
              </header>
              {r.powers.size ? (
                <ul aria-label="Collected bonuses" tabIndex={0}>
                  {[...r.powers].reverse().map((i) => {
                    const icon = perkIcons[i],
                      used =
                        i === 7 ||
                        (i === 20 && r.emergency) ||
                        (i === 21 && r.repaired);
                    return (
                      <li key={i} style={{ color: bonuses[i][1] }}>
                        <i
                          aria-hidden
                          style={{
                            backgroundPosition:
                              (icon % 5) * 25 +
                              "% " +
                              Math.floor(icon / 5) * 25 +
                              "%",
                          }}
                        />
                        <div>
                          <strong>{perks[i]}</strong>
                          <span>{bonuses[i][2]}</span>
                        </div>
                        <b>
                          {used
                            ? "Used"
                            : i === 20 || i === 21
                              ? "Ready"
                              : "Active"}
                        </b>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p>Steer into a glowing circle to collect a bonus.</p>
              )}
            </div>
            <button className="primary" onClick={() => game.resume()}>
              Resume
            </button>
            <button onClick={settings}>Settings</button>
            <button onClick={() => game.end()}>Finish & collect</button>
          </>
        ) : page === "summary" ? (
          <>
            <small>
              {game.record
                ? "New record"
                : s.runs === 0 && r.time < 11
                  ? "Q · Magnet pulls in Gold"
                  : s.runs === 0 && r.time < 17
                    ? "E · Turbo breaks hard rock"
                    : s.runs === 0 && r.time < 24
                      ? "R · Shield blocks damage"
                      : r.daily
                        ? "Daily challenge"
                        : "Run complete"}
            </small>
            <h1>{r.depth} m</h1>
            <p>Rewards collected</p>
            <Loot
              ore={game.summary.totals[0]}
              gems={game.summary.totals[1]}
              cores={game.summary.totals[2]}
            />
            <Debrief />
            {game.summary.finds.length > 0 && (
              <p>
                {game.summary.finds
                  .map((i) => (r.area === 3 ? minerals : finds)[i])
                  .join(" · ")}
              </p>
            )}
            <button className="primary" onClick={() => game.show("garage")}>
              Workshop
            </button>
            {start}
            <button onClick={() => game.back()}>Home</button>
          </>
        ) : page === "collection" ? null : page === "recovery" ? (
          <>
            <small>Checkpoint found</small>
            <h1>{s.active?.depth} m</h1>
            <p>Continue from your last checkpoint or keep your rewards now.</p>
            <button className="primary" onClick={() => game.recover(true)}>
              Resume digging
            </button>
            <button onClick={() => game.recover(false)}>
              Finish & collect
            </button>
          </>
        ) : page === "settings" ? (
          <>
            <h1>Settings</h1>
            {(["volume", "music", "effects", "sensitivity"] as const).map(
              (k) => (
                <label key={k}>
                  {k}
                  <input
                    type="range"
                    min={k === "sensitivity" ? 25 : 0}
                    max={k === "sensitivity" ? 200 : 100}
                    value={o[k]}
                    onChange={(e) => {
                      o[k] = +e.target.value;
                      game.redraw();
                    }}
                  />
                </label>
              ),
            )}
            {(["mute", "motion", "flash", "shake", "autoPick"] as const).map(
              (k) => (
                <label key={k}>
                  {
                    {
                      mute: "Mute audio",
                      motion: "Animations",
                      flash: "Light flashes",
                      shake: "Camera shake",
                      autoPick: "Auto-collect power-ups",
                    }[k]
                  }
                  <input
                    type="checkbox"
                    checked={o[k]}
                    onChange={() => {
                      o[k] = !o[k];
                      game.sound.update(r, o);
                      game.redraw();
                    }}
                  />
                </label>
              ),
            )}
            <label>
              Quality
              <select
                value={o.quality}
                onChange={(e) => {
                  o.quality = e.target.value;
                  game.redraw();
                }}
              >
                {["Auto", "Low", "High"].map((q) => (
                  <option key={q}>{q}</option>
                ))}
              </select>
            </label>
            <p>
              Tap or hold either side of the mine to steer. Swipe to turn. On
              desktop, drag or use A / D or arrow keys. Q magnet, E Turbo, R
              shield. P or Esc to pause. Break blocks to charge Super Drill. At
              100%, tap the meter or press Space for 8 seconds of faster
              drilling and 50% more Gold. Avoid lava and collect green repair
              kits.
            </p>
            {back}
            <button
              onClick={() => {
                (document.fullscreenElement
                  ? document.exitFullscreen()
                  : document.documentElement.requestFullscreen?.()
                )?.catch(() => {});
              }}
            >
              Toggle fullscreen
            </button>
            {game.prior !== "pause" && (
              <button onClick={() => game.show("reset")}>Reset progress</button>
            )}
          </>
        ) : page === "reset" ? (
          <>
            <h1>Erase progress?</h1>
            <p>
              This clears all upgrades, records and discoveries on this device.
            </p>
            {back}
            <button onClick={() => game.reset()}>Erase everything</button>
          </>
        ) : (
          <>
            <h1>Graphics interrupted</h1>
            <p>{game.error}</p>
            <button onClick={() => location.reload()}>Reload game</button>
          </>
        )}
      </section>
    </div>
  );
}
function Menu() {
  const ref = React.useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    display(el.shadowRoot || el.attachShadow({ mode: "open" }), game);
  }, []);
  return <div ref={ref} />;
}
function App() {
  useLayoutEffect(() => {
    document.getElementById("boot")?.remove();
  }, []);
  const [, render] = useReducer((n) => n + 1, 0);
  game.redraw = render;
  useLayoutEffect(() => {
    document
      .querySelector<HTMLButtonElement>("section button:not(:disabled)")
      ?.focus({ preventScroll: true });
  }, [game.page]);
  return (
    <main
      className={game.s.settings.motion ? "" : "still"}
      onClick={() => game.sound.play("click")}
    >
      {game.page === "playing" ? (
        <Hud />
      ) : ["ready", "garage", "worlds", "collection"].includes(game.page) ? (
        <Menu key={game.page} />
      ) : (
        <Panel />
      )}
      {game.vault.warning && (
        <div className="warning">{game.vault.warning}</div>
      )}
    </main>
  );
}
class Boundary extends React.Component<React.PropsWithChildren> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    game.pause();
  }
  render() {
    return this.state.failed ? (
      <div className="overlay">
        <button onClick={() => location.reload()}>
          Interface interrupted · Reload
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}

game.mount(document.querySelector("canvas")!);
createRoot(document.getElementById("root")!).render(
  <Boundary>
    <App />
  </Boundary>,
);
if (import.meta.hot) import.meta.hot.dispose(() => game.destroy());
