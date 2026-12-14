export type ProgressStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type SDK = {
  data?: ProgressStore;
  init(): Promise<void>;
  game: { gameplayStart(): void; gameplayStop(): void };
};
export class Lifecycle {
  private api?: SDK;
  data?: ProgressStore;
  private playing = false;
  private sent = false;
  private operation = 0;
  async load(init: () => Promise<SDK>) {
    const token = ++this.operation;
    try {
      const api = await init();
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([
          api.init(),
          new Promise<never>((_, reject) => {
            timer = setTimeout(reject, 8500);
          }),
        ]);
      } finally {
        clearTimeout(timer);
      }
      if (token !== this.operation) return;
      this.api = api;
      this.data = api.data;
      this.sync(this.playing);
    } catch {
      if (token === this.operation)
        console.warn("Portal unavailable · session only");
    }
  }
  sync(playing: boolean) {
    this.playing = playing;
    if (!this.api || playing === this.sent) return;
    try {
      if (playing) this.api.game.gameplayStart();
      else this.api.game.gameplayStop();
      this.sent = playing;
    } catch {
      this.api = undefined;
    }
  }
  dispose() {
    this.sync(false);
    this.operation++;
    this.api = undefined;
  }
}
export async function basicLaunch() {
  const portal = new Lifecycle();
  if (import.meta.env.MODE === "crazygames") {
    await portal.load(
      () =>
        new Promise<SDK>((resolve, reject) => {
          const script = document.createElement("script");
          const timeout = setTimeout(reject, 6000);
          script.src = "https://sdk.crazygames.com/crazygames-sdk-v3.js";
          script.onload = () => {
            clearTimeout(timeout);
            const sdk = (window as Window & { CrazyGames?: { SDK: SDK } })
              .CrazyGames?.SDK;
            if (sdk) resolve(sdk);
            else reject();
          };
          script.onerror = () => {
            clearTimeout(timeout);
            reject();
          };
          document.head.appendChild(script);
        }),
    );
  }
  return portal;
}
