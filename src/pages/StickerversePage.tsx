import { supabase } from "../lib/supabase";
import React, { useEffect, useRef, useState } from "react";
import { BookOpen, Gift, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";
import type { Task } from "../types";
import {
  blank,
  empty,
  monthKey,
  themeFor,
  labelFor,
  rarity,
  recoverRewards,
  progress,
  milestones,
  streakIndices,
  type Store,
  type Art,
  type Piece,
} from "../stickerverse/model";
import { stickerUrl } from "../stickerverse/Art";
import "../stickerverse/style.css";
import { parseBackup, mergeBackup } from "../stickerverse/backup";
function createScrapbookId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function StickerversePage() {
  const { user } = useAuth();
  return user ? <Studio key={user.id} id={user.id} /> : null;
}
function Studio({ id }: { id: string }) {
  const storage = "daynest.stickerverse.v1." + id;
  const [store, setStore] = useState<Store>(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(storage) || "{}");
      const valid: Store = {};
      for (const [month, collection] of Object.entries(raw ?? {})) {
        try {
          Object.assign(
            valid,
            parseBackup(
              JSON.stringify({
                version: 1,
                account: id,
                collections: { [month]: collection },
              }),
              id,
            ),
          );
        } catch {
          /* Skip malformed collections without crashing the page. */
        }
      }
      return valid;
    } catch {
      return {};
    }
  });
  const [current, setCurrent] = useState(monthKey);
  const [month, setMonth] = useState(monthKey);
  const [revision, setRevision] = useState(0);
  const [bookId, setBookId] = useState("original");
  const [books, setBooks] = useState<
    Record<string, Record<string, { name: string; art: Art }>>
  >(() => {
    try {
      return JSON.parse(localStorage.getItem(storage + ".books") || "{}");
    } catch {
      return {};
    }
  });
  const saveBooks = (next: typeof books) => {
    try {
      localStorage.setItem(storage + ".books", JSON.stringify(next));
      setBooks(next);
      return true;
    } catch {
      setError("Could not save scrapbook");
      return false;
    }
  };
  useEffect(() => {
    setBookId("original");
  }, [month]);
  const [tab, setTab] = useState("Album");
  const [rules, setRules] = useState(false);
  const [notice, setNotice] = useState("");
  const [reward, setReward] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudStatus, setCloudStatus] = useState("Connecting to cloud…");
  const cloudBaseline = useRef("");
  useEffect(() => {
    let active = true;
    (async () => {
      const { data, error } = await supabase
        .from("stickerverse_cloud")
        .select("collections,books")
        .eq("user_id", id)
        .maybeSingle();
      if (!active) return;
      if (error) {
        setCloudStatus("Cloud unavailable; local saving remains active.");
        return;
      }
      if (data) {
        const merged = mergeBackup(data.collections as Store, latest.current);
        const localBooks = JSON.parse(
          localStorage.getItem(storage + ".books") || "{}",
        );
        const combined = { ...data.books };
        for (const m of Object.keys(localBooks))
          combined[m] = { ...localBooks[m], ...combined[m] };
        save(merged);
        saveBooks(combined);
        setRevision((v) => v + 1);
      }
      setCloudReady(true);
    })().catch(() =>
      setCloudStatus("Cloud load failed; local saving remains active."),
    );
    return () => {
      active = false;
    };
  }, [id]);
  useEffect(() => {
    if (!cloudReady) return;
    const snapshot = JSON.stringify({ store, books });
    if (snapshot === cloudBaseline.current) return;
    const timer = setTimeout(async () => {
      const { error } = await supabase
        .from("stickerverse_cloud")
        .upsert({
          user_id: id,
          collections: store,
          books,
          updated_at: new Date().toISOString(),
        });
      if (error) setCloudStatus("Cloud save failed; artwork remains local.");
      else {
        cloudBaseline.current = snapshot;
        setCloudStatus("Saved to cloud");
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [store, books, cloudReady, id]);
  const latest = useRef(store);
  latest.current = store;
  const save = (next: Store) => {
    try {
      const original = localStorage.getItem(storage);
      if (original && !localStorage.getItem(storage + ".pre-update-backup")) {
        localStorage.setItem(storage + ".pre-update-backup", original);
      }
      localStorage.setItem(storage, JSON.stringify(next));
      setStore(next);
      latest.current = next;
      setError("");
      return true;
    } catch {
      setError(
        "Browser storage is unavailable or full. Changes were not saved.",
      );
      return false;
    }
  };
  useEffect(() => {
    let active = true;
    let busy = false;
    async function check() {
      if (busy) return;
      busy = true;
      const key = monthKey();
      setCurrent(key);
      try {
        const { tasks } = await apiRequest<{ tasks: Task[] }>("/api/tasks");
        if (!active) return;
        const old = latest.current;
        const next = recoverRewards(
          old,
          tasks.filter((t) => t.user_id === id),
        );
        if (JSON.stringify(next) !== JSON.stringify(old)) {
          const added = (next[key]?.unlocked ?? []).filter(
            (i) => !old[key]?.unlocked.includes(i),
          );
          save(next);
          if (added.length) {
            setMonth(key);
            setReward(added);
          }
        }
        setNotice("Checked current task records.");
      } catch {
        if (active) setNotice("Task data unavailable. No new rewards checked.");
      } finally {
        busy = false;
      }
    }
    void check();
    const timer = window.setInterval(check, 60000);
    window.addEventListener("focus", check);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, [id]);
  const collection = store[month] ?? empty();
  const [theme, color, names] = themeFor(month);
  const stickers = names.split("|");
  const p = progress(collection.days);
  const next = milestones.findIndex((_, i) => !collection.unlocked.includes(i));
  const years = [
    ...new Set([
      current.slice(0, 4),
      month.slice(0, 4),
      ...Object.keys(store).map((m) => m.slice(0, 4)),
    ]),
  ]
    .sort()
    .reverse();
  const months = Array.from(
    { length: 12 },
    (_, i) => month.slice(0, 4) + "-" + String(i + 1).padStart(2, "0"),
  );
  const memories = [...new Set([current, ...Object.keys(store)])]
    .sort()
    .reverse();
  const future = month > current;
  const monthLabel = (m: string) =>
    new Date(m + "-01T12:00:00").toLocaleDateString(undefined, {
      month: "long",
      year: "numeric",
    });
  function exportBackup() {
    const blob = new Blob(
      [
        JSON.stringify(
          { version: 1, account: id, collections: latest.current },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "DayNest-Stickerverse-backup.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function importBackup(file: File) {
    try {
      if (file.size > 5000000) throw Error("Backup exceeds 5 MB.");
      const incoming = parseBackup(await file.text(), id);
      if (
        !window.confirm(
          "Merge backup? Existing saved artwork takes priority. Unsaved edits will be lost.",
        )
      )
        return;
      if (save(mergeBackup(latest.current, incoming))) {
        setRevision((r) => r + 1);
        setNotice("Backup imported. Existing artwork preserved.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invalid backup.");
    }
  }
  const title = new Date(month + "-01T12:00:00").toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
  return (
    <section className="sv">
      <header className="sv-head">
        <div>
          <h1>Stickerverse</h1>
          <p>Little achievements, beautiful memories.</p>
        </div>
        <button onClick={() => setRules(true)}>
          <BookOpen size={16} /> Rules
        </button>
      </header>
      <div className="sv-banner" style={{ background: color }}>
        <div>
          <small>{title}</small>
          <h2>{theme}</h2>
          <p>Collect tiny treasures, one productive day at a time.</p>
        </div>
        <img src={stickerUrl(month, 11)} alt="Monthly mascot" />
      </div>
      <div className="sv-stats">
        <div>
          <strong>{collection.unlocked.length}/12</strong> collected
        </div>
        <div>
          <strong>
            {Math.round((collection.unlocked.length / 12) * 100)}%
          </strong>{" "}
          complete
        </div>
        <div>
          <strong>
            {Object.values(store).reduce((n, c) => n + c.unlocked.length, 0)}
          </strong>{" "}
          all-time stickers
        </div>
      </div>
      <div className="sv-progress">
        <span
          style={{ width: `${(collection.unlocked.length / 12) * 100}%` }}
        />
      </div>
      <p role="status">
        {notice} {error}
      </p>
      <div className="sv-toolbar">
        {["Album", "Scrapbook", "My Memories"].map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
        <select
          aria-label="Collection year"
          value={month.slice(0, 4)}
          onChange={(e) => setMonth(e.target.value + month.slice(4))}
        >
          {years.map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
        <select
          aria-label="Collection month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        >
          {months.map((m) => (
            <option key={m} value={m}>
              {monthLabel(m)}
            </option>
          ))}
        </select>
      </div>
      <div className="sv-toolbar">
        <button onClick={exportBackup}>Export backup</button>
        <label>
          Import backup{" "}
          <input
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void importBackup(f);
            }}
          />
        </label>
      </div>

      <div className="sv-panel" style={{ marginBottom: "12px" }}>
        <small style={{ lineHeight: 1.6 }}>
          {cloudStatus}. Your stickers and scrapbooks also have a local copy.
          Export a backup to protect your memories or transfer them to another
          device.
        </small>
      </div>

      {future && (
        <p>
          Future collection preview — rewards and scrapbook open in this month.
        </p>
      )}
      {tab === "Album" && (
        <>
          <div className="sv-panel">
            <h3>Next reward</h3>
            <p>
              {next < 0
                ? "Collection complete!"
                : `${stickers[next]} · ${labelFor(next)}`}
            </p>
            <p>
              {p.count} productive days · {p.longest} best consecutive streak
              this month
            </p>
            <small>
              Visit Stickerverse after completing your scheduled tasks to record
              today.
            </small>
          </div>
          <div className="sv-grid">
            {stickers.map((name, i) => (
              <article key={i} className="sv-panel">
                <img
                  className={collection.unlocked.includes(i) ? "" : "sv-locked"}
                  src={stickerUrl(month, i)}
                  alt={
                    collection.unlocked.includes(i) ? name : "Locked sticker"
                  }
                />
                <strong>{name}</strong>
                <small>
                  {rarity(i)} ·{" "}
                  {collection.unlocked.includes(i) ? "Collected" : "Locked"}
                </small>
                <small>{labelFor(i)}</small>
              </article>
            ))}
          </div>
        </>
      )}
      {tab === "Scrapbook" && !future && (
        <div className="sv-panel">
          <div className="sv-toolbar">
            <select
              aria-label="Saved scrapbooks"
              value={bookId}
              onChange={(e) => setBookId(e.target.value)}
            >
              <option value="original">Original scrapbook</option>
              {Object.entries(books[month] || {}).map(([key, b]) => (
                <option key={key} value={key}>
                  {b.name}
                </option>
              ))}
            </select>
            <button
              onClick={() => {
                const name = window.prompt("Scrapbook name", "New scrapbook");
                if (!name?.trim()) return;
                const key = createScrapbookId();
                if (
                  saveBooks({
                    ...books,
                    [month]: {
                      ...books[month],
                      [key]: {
                        name: name.trim(),
                        art: { background: "#ffffff", pieces: [] },
                      },
                    },
                  })
                )
                  setBookId(key);
              }}
            >
              New scrapbook
            </button>
          </div>
          <Editor
            key={month + ":" + revision + ":" + bookId}
            month={month}
            unlocked={collection.unlocked}
            initial={
              bookId === "original"
                ? (collection.art ?? blank())
                : (books[month]?.[bookId]?.art ?? blank())
            }
            onSave={(art) =>
              bookId !== "original"
                ? saveBooks({
                    ...books,
                    [month]: {
                      ...books[month],
                      [bookId]: { ...books[month][bookId], art },
                    },
                  })
                : save({
                    ...latest.current,
                    [month]: { ...(latest.current[month] ?? empty()), art },
                  })
            }
          />
        </div>
      )}
      {tab === "My Memories" && (
        <div className="sv-grid">
          {memories.map((m) => (
            <article className="sv-panel" key={m}>
              <img src={stickerUrl(m, 11)} alt="Collection cover" />
              <strong>
                {monthLabel(m)} · {themeFor(m)[0]}
              </strong>
              <p>
                {store[m]?.unlocked.length ?? 0}/12 ·{" "}
                {Math.round(((store[m]?.unlocked.length ?? 0) / 12) * 100)}%
              </p>
              <button
                onClick={() => {
                  setMonth(m);
                  setTab("Scrapbook");
                }}
              >
                {store[m]?.art ? "Reopen artwork" : "Create scrapbook"}
              </button>
            </article>
          ))}
        </div>
      )}
      {rules && (
        <div className="sv-overlay" onClick={() => setRules(false)}>
          <div
            className="sv-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Stickerverse rules"
            onClick={(e) => e.stopPropagation()}
          >
            <button aria-label="Close rules" onClick={() => setRules(false)}>
              <X size={18} />
            </button>
            <h2>How to collect stickers</h2>
            <p>
              Complete all tasks scheduled for today, with at least one
              completed today. Open Stickerverse to record your productive day.
              Miss a day and your consecutive streak resets, but earned stickers
              stay. Repeated clicks cannot earn duplicate stickers. Multiple
              milestones can unlock on one day. Each month starts a new
              collection; previous months stay in My Memories. Only unlocked
              stickers can be used in your scrapbook. Collections are local to
              this browser and account; clearing browser data removes them. No
              historical days are assumed.
            </p>

            <h3>♡ Your Memories &amp; Device Sync</h3>

            <p>
              Your collected stickers and scrapbook creations are saved locally
              in your current browser.
            </p>

            <p>
              Stickers and scrapbooks do not automatically sync between your
              laptop, mobile or tablet, even when using the same DayNest
              account.
            </p>

            <h3>Take your memories with you</h3>

            <p>1. Save your scrapbook and click Export backup.</p>
            <p>2. Transfer the downloaded JSON file to your new device.</p>
            <p>3. Log in using the same DayNest account.</p>
            <p>4. Click Import backup and select your saved file.</p>

            <p>
              Existing saved artwork on the receiving device will not be
              overwritten.
            </p>

            <h3>Protect your precious memories</h3>

            <p>
              Always export a backup before clearing browser data, uninstalling
              your browser or switching devices.
            </p>

            <p>
              ♡ Every little achievement deserves to be remembered. Keep your
              memories safe!
            </p>
            <div className="sv-rules">
              {milestones.map((_, i) => (
                <div key={i}>
                  {rarity(i)} — {labelFor(i)}
                </div>
              ))}
            </div>
            <button onClick={() => setRules(false)}>Got it! ♡</button>
          </div>
        </div>
      )}
      {reward.length > 0 && (
        <div className="sv-overlay">
          <div
            className="sv-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="New sticker"
          >
            <Gift />
            <h2>New sticker unlocked!</h2>
            <img
              className="sv-celebrate"
              src={stickerUrl(month, reward[0])}
              alt="New sticker"
            />
            <h3>{stickers[reward[0]]}</h3>
            <p>
              {rarity(reward[0])} · {collection.unlocked.length}/12 collected
            </p>
            <p>Your little efforts are turning into beautiful memories.</p>
            <button onClick={() => setReward((r) => r.slice(1))}>
              Lovely!
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
function Editor({
  month,
  unlocked,
  initial,
  onSave,
}: {
  month: string;
  unlocked: number[];
  initial: Art;
  onSave: (a: Art) => boolean;
}) {
  const [history, setHistory] = useState<Art[]>([initial]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState("");
  const [caption, setCaption] = useState("");
  const [msg, setMsg] = useState("");
  const art = history[index];
  const canvas = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    id: string;
    x: number;
    y: number;
    px: number;
    py: number;
  } | null>(null);
  const [preview, setPreview] = useState<Piece | null>(null);
  const commit = (a: Art) => {
    const next = [...history.slice(0, index + 1), a].slice(-100);
    setHistory(next);
    setIndex(next.length - 1);
    setMsg(
      onSave(a)
        ? "Saved automatically."
        : "Save failed. Export PNG to keep your work.",
    );
  };
  const add = (kind: Piece["kind"], value: string) => {
    if (art.pieces.length >= 2000) {
      setMsg("Scrapbook piece limit reached.");
      return;
    }
    const id = crypto.randomUUID?.() ?? String(Date.now());
    commit({
      ...art,
      pieces: [
        ...art.pieces,
        {
          id,
          kind,
          value,
          x: 50,
          y: 50,
          size: kind === "text" ? 20 : 90,
          angle: 0,
        },
      ],
    });
    setSelected(id);
  };
  const piece = art.pieces.find((p) => p.id === selected);
  const update = (v: Partial<Piece>) =>
    commit({
      ...art,
      pieces: art.pieces.map((p) => (p.id === selected ? { ...p, ...v } : p)),
    });
  async function download() {
    try {
      const c = document.createElement("canvas");
      c.width = 800;
      c.height = 800;
      const ctx = c.getContext("2d");
      if (!ctx) throw Error();
      ctx.fillStyle = art.background;
      ctx.fillRect(0, 0, 800, 800);
      for (const p of art.pieces) {
        ctx.save();
        ctx.translate(p.x * 8, p.y * 8);
        ctx.rotate((p.angle * Math.PI) / 180);
        const s = p.size * 2;
        if (p.kind === "sticker") {
          if (!unlocked.includes(Number(p.value))) {
            ctx.restore();
            continue;
          }
          const im = new Image();
          im.src = stickerUrl(month, Number(p.value));
          await im.decode();
          ctx.drawImage(im, -s / 2, -s / 2, s, s);
        } else if (p.kind === "tape") {
          ctx.fillStyle = "#c5a9e8";
          ctx.fillRect(-s / 2, -s / 7, s, s / 3.5);
        } else {
          ctx.font = `${s}px sans-serif`;
          ctx.fillStyle = "#755b86";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(p.value, 0, 0);
        }
        ctx.restore();
      }
      const a = document.createElement("a");
      a.download = `DayNest-${month}.png`;
      a.href = c.toDataURL("image/png");
      a.click();
      setMsg("PNG prepared.");
    } catch {
      setMsg("PNG export failed. Please try again.");
    }
  }
  return (
    <div className="sv-panel">
      <div className="sv-toolbar">
        <button
          disabled={index === 0}
          onClick={() => {
            setIndex(index - 1);
            onSave(history[index - 1]);
          }}
        >
          Undo
        </button>
        <button
          disabled={index === history.length - 1}
          onClick={() => {
            setIndex(index + 1);
            onSave(history[index + 1]);
          }}
        >
          Redo
        </button>
        <button
          onClick={() => {
            setMsg(
              onSave(art)
                ? "Scrapbook saved."
                : "Save failed. Export PNG to keep your work.",
            );
          }}
        >
          Save
        </button>
        <button onClick={download}>Export PNG</button>
        <label>
          Paper{" "}
          <input
            type="color"
            value={art.background}
            onChange={(e) => commit({ ...art, background: e.target.value })}
          />
        </label>
      </div>
      <div
        className="sv-canvas"
        ref={canvas}
        style={{ background: art.background }}
      >
        {art.pieces
          .filter(
            (p) => p.kind !== "sticker" || unlocked.includes(Number(p.value)),
          )
          .map((original) => {
            const p = preview?.id === original.id ? preview : original;
            return (
              <div
                key={p.id}
                role="button"
                tabIndex={0}
                aria-label={`Select ${p.kind}`}
                className={"sv-piece " + (selected === p.id ? "selected" : "")}
                style={{
                  left: p.x + "%",
                  top: p.y + "%",
                  transform: `translate(-50%,-50%) rotate(${p.angle}deg)`,
                  width:
                    p.kind === "sticker" || p.kind === "tape"
                      ? p.size / 4 + "%"
                      : undefined,
                  fontSize: p.size / 4 + "cqw",
                }}
                onFocus={() => setSelected(p.id)}
                onPointerDown={(e) => {
                  setSelected(p.id);
                  drag.current = {
                    id: p.id,
                    x: e.clientX,
                    y: e.clientY,
                    px: p.x,
                    py: p.y,
                  };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  const d = drag.current;
                  const rect = canvas.current?.getBoundingClientRect();
                  if (d?.id === p.id && rect)
                    setPreview({
                      ...p,
                      x: Math.max(
                        0,
                        Math.min(
                          100,
                          d.px + ((e.clientX - d.x) / rect.width) * 100,
                        ),
                      ),
                      y: Math.max(
                        0,
                        Math.min(
                          100,
                          d.py + ((e.clientY - d.y) / rect.height) * 100,
                        ),
                      ),
                    });
                }}
                onPointerCancel={() => {
                  drag.current = null;
                  setPreview(null);
                }}
                onPointerUp={() => {
                  if (preview)
                    commit({
                      ...art,
                      pieces: art.pieces.map((q) =>
                        q.id === preview.id ? preview : q,
                      ),
                    });
                  drag.current = null;
                  setPreview(null);
                }}
              >
                {p.kind === "sticker" ? (
                  <img
                    draggable={false}
                    src={stickerUrl(month, Number(p.value))}
                    alt="Sticker"
                  />
                ) : p.kind === "tape" ? (
                  <div className="sv-tape" />
                ) : (
                  p.value
                )}
              </div>
            );
          })}
      </div>
      <p role="status">
        {msg} Edits are saved automatically on this device when storage is
        available.
      </p>
      <div className="sv-toolbar">
        {unlocked.map((i) => (
          <button
            key={i}
            aria-label={`Add ${themeFor(month)[2].split("|")[i]}`}
            onClick={() => add("sticker", String(i))}
          >
            <img width="48" src={stickerUrl(month, i)} alt="" />
          </button>
        ))}
        {!unlocked.length && (
          <small>Earn stickers to decorate your scrapbook.</small>
        )}
      </div>
      <div className="sv-toolbar">
        <input
          aria-label="Caption"
          maxLength={100}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Write a little memory"
        />
        <button
          disabled={!caption.trim()}
          onClick={() => {
            add("text", caption);
            setCaption("");
          }}
        >
          Add text
        </button>
        <button onClick={() => add("tape", "")}>Washi tape</button>
        <button onClick={() => add("doodle", "♡ ✧")}>Doodle</button>
      </div>
      {piece && (
        <div className="sv-toolbar">
          <label>
            Size{" "}
            <input
              type="range"
              min="12"
              max="180"
              value={piece.size}
              onChange={(e) => update({ size: Number(e.target.value) })}
            />
          </label>
          <label>
            Rotate{" "}
            <input
              type="range"
              min="-180"
              max="180"
              value={piece.angle}
              onChange={(e) => update({ angle: Number(e.target.value) })}
            />
          </label>
          <label>
            X{" "}
            <input
              type="range"
              min="0"
              max="100"
              value={piece.x}
              onChange={(e) => update({ x: Number(e.target.value) })}
            />
          </label>
          <label>
            Y{" "}
            <input
              type="range"
              min="0"
              max="100"
              value={piece.y}
              onChange={(e) => update({ y: Number(e.target.value) })}
            />
          </label>
          <button
            onClick={() =>
              commit({
                ...art,
                pieces: [...art.pieces.filter((p) => p.id !== selected), piece],
              })
            }
          >
            Bring front
          </button>
          <button
            onClick={() =>
              commit({
                ...art,
                pieces: [piece, ...art.pieces.filter((p) => p.id !== selected)],
              })
            }
          >
            Send back
          </button>
          <button
            onClick={() => {
              commit({
                ...art,
                pieces: art.pieces.filter((p) => p.id !== selected),
              });
              setSelected("");
            }}
          >
            Remove
          </button>
        </div>
      )}
    </div>
  );
}
