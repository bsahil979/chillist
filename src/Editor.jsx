import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { categories, limits, units } from "../shared/inventory";
export default function Editor({ item, remove, busy, error, close, save }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (!remove) data.quantity = Number(data.quantity);
    save(data);
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby="title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form onSubmit={submit}>
        <div className="row">
          <h2 id="title">
            {remove ? "Remove item?" : item._id ? "Edit item" : "Add item"}
          </h2>
          <button
            type="button"
            aria-label="Close"
            disabled={busy}
            onClick={close}
          >
            <X />
          </button>
        </div>
        {remove ? (
          <p>
            Remove <strong>{item.name}</strong> from your fridge? This cannot be
            undone.
          </p>
        ) : (
          <>
            <label>
              Item name
              <input
                required
                name="name"
                maxLength={limits.nameLength}
                pattern=".*\S.*"
                placeholder="e.g. Blueberries"
                defaultValue={item.name}
              />
            </label>
            <div className="pair">
              <label>
                Quantity
                <input
                  type="number"
                  name="quantity"
                  required
                  min={limits.minQuantity}
                  max={limits.maxQuantity}
                  step="any"
                  defaultValue={item.quantity ?? 1}
                  aria-describedby="quantity-help"
                />
                <small id="quantity-help">
                  Enter {limits.minQuantity} to {limits.maxQuantity}.
                </small>
              </label>
              <label>
                Unit
                <select name="unit" defaultValue={item.unit}>
                  {units.map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Category
              <select name="category" defaultValue={item.category}>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Expiry date
              <input
                required
                name="expiry"
                type="date"
                min="0001-01-01"
                max="9999-12-31"
                defaultValue={item.expiry}
              />
            </label>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <footer>
          <button type="button" disabled={busy} onClick={close}>
            Cancel
          </button>
          <button className={remove ? "danger" : "primary"} disabled={busy}>
            {busy
              ? "Saving…"
              : remove
                ? "Remove"
                : item._id
                  ? "Save changes"
                  : "Add item"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
