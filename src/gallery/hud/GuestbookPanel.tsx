import { useEffect, useRef, useState, type FormEvent } from "react";
import { NAME_MAX, useGuestbook } from "@/data/guestbook";

// The Dog Park's guestbook, inside the exhibit panel: sign with your name (once per browser),
// then see everyone who's been.

const dateLabel = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

const SignForm = ({ accent }: { accent: string }) => {
  const sign = useGuestbook((state) => state.sign);
  const [name, setName] = useState("");
  const [trap, setTrap] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const openedAt = useRef(Date.now());

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(await sign(name, { trap, openedAt: openedAt.current }));
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="rounded-[0.9em] border-2 border-arcade-ink bg-white p-[1em] shadow-[0_0.2em_0_#1B1F33]">
      <label htmlFor="guestbook-name" className="block text-[0.95em] font-bold text-arcade-ink">
        Leave your paw print
      </label>
      <p className="mb-[0.6em] text-[0.8em] text-arcade-slate">Just your name. No sign-up.</p>
      <div className="flex gap-[0.5em]">
        <input
          id="guestbook-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={NAME_MAX}
          autoComplete="name"
          placeholder="Your name"
          className="min-w-0 flex-1 rounded-[0.6em] border-2 border-arcade-ink px-[0.7em] py-[0.45em] text-[0.95em] text-arcade-ink outline-none focus:ring-2"
          style={{ ["--tw-ring-color" as string]: accent }}
        />
        <button
          type="submit"
          disabled={busy || !name.trim()}
          className="shrink-0 rounded-[0.6em] border-2 border-arcade-ink px-[0.9em] text-[0.9em] font-bold text-white shadow-[0_0.15em_0_#1B1F33] disabled:opacity-50"
          style={{ background: accent }}
        >
          {busy ? "Signing…" : "Sign"}
        </button>
      </div>
      {/* People never see or fill this; form-filling bots do. Named so browsers won't autofill it. */}
      <input
        type="text"
        name="no_bones_here"
        value={trap}
        onChange={(event) => setTrap(event.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute -left-[9999px] h-px w-px opacity-0"
      />
      {error && (
        <p role="alert" className="mt-[0.5em] text-[0.82em] font-semibold text-[#C0392B]">
          {error}
        </p>
      )}
      <p className="mt-[0.6em] text-[0.72em] leading-snug text-arcade-slate">
        Your name is shown here publicly. This browser remembers that you signed, so it's one paw print per visitor.
      </p>
    </form>
  );
};

const GuestbookPanel = ({ accent }: { accent: string }) => {
  const { status, entries, mine, load } = useGuestbook();

  useEffect(() => {
    void load();
  }, [load]);

  if (status === "offline" && entries.length === 0) {
    return (
      <p className="mt-[0.6em] text-[0.92em] leading-relaxed text-arcade-ink">
        The guestbook is taking a nap. Come back soon to leave your paw print!
      </p>
    );
  }

  return (
    <>
      <div className="mt-[0.4em]">
        {mine ? (
          <div className="rounded-[0.9em] border-2 border-arcade-ink px-[1em] py-[0.8em] shadow-[0_0.2em_0_#1B1F33]" style={{ background: `${accent}22` }}>
            <p className="text-[0.95em] text-arcade-ink">
              🐾 You're in the book as <b>{mine.name}</b>.
            </p>
            <p className="text-[0.78em] text-arcade-slate">
              {mine.pending
                ? "Thanks for stopping by! Your name will show up on the board after a quick check."
                : `Signed ${dateLabel(mine.at)}. Thanks for stopping by!`}
            </p>
          </div>
        ) : (
          <SignForm accent={accent} />
        )}
      </div>

      <section className="mt-[1.4em]">
        <h3 className="mb-[0.6em] text-[0.72em] font-bold uppercase tracking-[0.14em] text-arcade-slate">
          {status === "loading" && entries.length === 0
            ? "Fetching the guestbook…"
            : `${entries.length} ${entries.length === 1 ? "visitor" : "visitors"} so far`}
        </h3>
        {entries.length === 0 && status === "ready" ? (
          <p className="text-[0.88em] text-arcade-slate">No paw prints yet. Be the first!</p>
        ) : (
          <ul className="grid grid-cols-2 gap-[0.5em]">
            {entries.map((entry, i) => (
              <li
                key={`${entry.at}-${i}`}
                className="rounded-[0.7em] border-2 border-arcade-ink/80 bg-white px-[0.7em] py-[0.45em]"
                style={mine && entry.name === mine.name && entry.at === mine.at ? { borderColor: accent, background: `${accent}14` } : undefined}
              >
                <div className="truncate text-[0.88em] font-semibold text-arcade-ink">{entry.name}</div>
                <div className="text-[0.7em] text-arcade-slate">{dateLabel(entry.at)}</div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
};

export default GuestbookPanel;
