import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Refrigerator,
  CalendarDays,
  Plus,
  Search,
  Pencil,
  Trash2,
  ArrowUpDown,
  Clock3,
} from "lucide-react";
import { daysLeft, status, dateKey, soonDays } from "../shared/inventory";
import Editor from "./Editor";
import "./style.css";

const foods = {
  strawber: "🍓",
  milk: "🥛",
  avocado: "🥑",
  sourdough: "🍞",
  yogurt: "🥣",
  carrot: "🥕",
  egg: "🥚",
  orange: "🍊",
  cheddar: "🧀",
  spinach: "🥬",
  apple: "🍎",
  banana: "🍌",
  tomato: "🍅",
  blueber: "🫐",
  chicken: "🍗",
  broccoli: "🥦",
};
const icons = {
  Produce: "🥬",
  Dairy: "🧀",
  Protein: "🥩",
  Bakery: "🥖",
  Drinks: "🧃",
  Other: "🍽️",
};
function food(item) {
  return (
    Object.entries(foods).find(([key]) =>
      item.name.toLowerCase().includes(key),
    )?.[1] || icons[item.category]
  );
}
async function request(method = "GET", id = "", data) {
  if (__BROWSER_DEMO__) {
    const { browserRequest } = await import("./browserDemo.js");
    return browserRequest(method, id, data);
  }
  const response = await fetch("/api/items" + (id ? "/" + id : ""), {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (response.status === 204) return;
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error);
    error.status = response.status;
    throw error;
  }
  return result;
}
const badgeColors = { Expired: "red", "Use soon": "amber", Fresh: "green" };
function ItemRow({ item, open }) {
  const d = item.days;
  const label =
    d < 0
      ? "Expired"
      : d === 0
        ? "Today"
        : d === 1
          ? "Tomorrow"
          : d + " days left";
  return (
    <div className="entry">
      <div className="food">
        <span aria-hidden="true">{food(item)}</span>
        <div>
          {item.name}
          <small>{item.category}</small>
        </div>
      </div>
      <div>
        {item.quantity} {item.unit}
      </div>
      <time dateTime={item.expiry}>
        {new Date(item.expiry + "T12:00:00").toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}
      </time>
      <div>
        <span className={"badge " + badgeColors[status(d)]}>{label}</span>
      </div>
      <div className="actions">
        <button aria-label={"Edit " + item.name} onClick={() => open({ item })}>
          <Pencil />
        </button>
        <button
          aria-label={"Remove " + item.name}
          onClick={() => open({ item, remove: true })}
        >
          <Trash2 />
        </button>
      </div>
    </div>
  );
}
function App() {
  const [items, setItems] = useState([]);
  const [today, setToday] = useState(dateKey);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All items");
  const [sort, setSort] = useState("Expiry date");
  async function load() {
    setLoading(true);
    setError("");
    try {
      setItems(await request());
    } catch {
      setError("Could not load your fridge. Check the server and try again.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
    const timer = setInterval(() => setToday(dateKey()), 30000);
    return () => clearInterval(timer);
  }, []);
  function reset() {
    setQuery("");
    setFilter("All items");
  }
  async function save(data) {
    setNotice("");
    setBusy(true);
    setError("");
    const { item, remove } = modal;
    try {
      const result = await request(
        remove ? "DELETE" : item._id ? "PUT" : "POST",
        item._id,
        remove ? undefined : data,
      );
      setItems((prev) => [
        ...prev.filter((i) => i._id !== item._id),
        ...(result ? [result] : []),
      ]);
      if (!remove) reset();
      setModal(null);
    } catch (e) {
      if (item._id && e.status === 404) {
        setModal(null);
        setNotice(
          `${item.name} was already removed. The list has been refreshed.`,
        );
        await load();
      } else {
        setError(
          e.status
            ? e.message
            : "Could not save changes. Check your connection and try again.",
        );
      }
    } finally {
      setBusy(false);
    }
  }
  const rows = items.map((i) => ({ ...i, days: daysLeft(i.expiry, today) }));
  const matches = (r, f) => f === "All items" || status(r.days) === f;
  const count = (f) => rows.filter((r) => matches(r, f)).length;
  const visible = rows
    .filter(
      (r) =>
        matches(r, filter) &&
        r.name.toLowerCase().includes(query.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        (sort === "Expiry date" ? a.days - b.days : 0) ||
        a.name.localeCompare(b.name),
    );
  const soon = count("Use soon");
  return (
    <>
      <header>
        <div className="wrap row">
          <div className="brand">
            <Refrigerator />
            Chillist
          </div>
          <div className="date">
            <CalendarDays />
            {new Date(today + "T12:00:00").toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </div>
        </div>
      </header>
      <main className="wrap">
        <section className="hero">
          <div>
            <h1>My fridge</h1>
            <p>
              <Clock3 />
              {loading
                ? "Checking dates…"
                : error && !modal
                  ? "Inventory unavailable"
                  : soon
                    ? soon +
                      " " +
                      (soon === 1 ? "item expires" : "items expire") +
                      ` within ${soonDays} days`
                    : `No items expiring within ${soonDays} days`}
            </p>
          </div>
          <img src="/groceries.svg" alt="" />
        </section>
        <div className="row heading">
          <div>
            <h2>Inventory</h2>
            {__BROWSER_DEMO__ && (
              <small>Demo · Saved in this browser only</small>
            )}
          </div>
          <button
            className="primary"
            disabled={loading || !!(error && !modal)}
            onClick={() => setModal({ item: {} })}
          >
            <Plus />
            Add item
          </button>
        </div>
        <div className="tools">
          <div className="tabs">
            {["All items", "Use soon", "Fresh", "Expired"].map((f) => (
              <button
                key={f}
                aria-pressed={f === filter}
                onClick={() => setFilter(f)}
              >
                {f}
                <b>{count(f)}</b>
              </button>
            ))}
          </div>
          <div className="controls">
            <label>
              <Search />
              <input
                type="search"
                aria-label="Search inventory"
                value={query}
                placeholder="Search items"
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <label>
              <ArrowUpDown />
              <select
                aria-label="Sort by"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option>Expiry date</option>
                <option>Name</option>
              </select>
            </label>
          </div>
        </div>
        {notice && !loading && !error && (
          <p className="notice" role="status">
            {notice}
            <button onClick={() => setNotice("")}>Dismiss</button>
          </p>
        )}
        <section className="list" aria-label="Inventory">
          <div className="entry columns">
            <span>Item</span>
            <span>Quantity</span>
            <span>Expiry date</span>
            <span>Status</span>
            <span>Actions</span>
          </div>
          {loading ? (
            <p>Loading…</p>
          ) : error && !modal ? (
            <p role="alert">
              {error} <button onClick={load}>Retry</button>
            </p>
          ) : visible.length ? (
            visible.map((i) => <ItemRow key={i._id} item={i} open={setModal} />)
          ) : (
            <p>
              {items.length ? (
                <>
                  No matching items.{" "}
                  <button onClick={reset}>Clear filters</button>
                </>
              ) : (
                "Your fridge is empty. Add your first item to get started."
              )}
            </p>
          )}
        </section>
      </main>
      {modal && (
        <Editor
          {...modal}
          error={error}
          busy={busy}
          close={() => {
            setError("");
            setModal(null);
          }}
          save={save}
        />
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
