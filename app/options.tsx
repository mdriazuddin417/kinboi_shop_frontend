import { useState } from "react";
import { Check, Plus, Layers3 } from "lucide-react";
import type { Product, OptionRow } from "../shared";
const palette: Record<string, string> = {
  white: "#fff",
  black: "#191b22",
  yellow: "#ffdc39",
  red: "#ed4249",
  blue: "#2867dc",
  green: "#1da672",
  pink: "#f39cbe",
  navy: "#222c51",
  grey: "#a4abb8",
  brown: "#87491e",
};
function Swatch({ name }: { name: string }) {
  return (
    <i
      className="colorDot"
      style={{ backgroundColor: palette[name.toLowerCase()] || name }}
    />
  );
}
type Attr = { name: string; value: string };
function attrs(o: OptionRow): Attr[] {
  return (
    o.attributes ??
    [
      { name: "Product type", value: o.kind },
      { name: "Color", value: o.color },
      { name: "Size", value: o.size },
    ].filter((x) => x.value)
  );
}
const keyOf = (a: Attr[]) => a.map((x) => x.value).join(" / ");
export function optionName(o: OptionRow) {
  return keyOf(attrs(o));
}
export function CategoryPicker({
  categories,
  value,
}: {
  categories: { name: string }[];
  value: string;
}) {
  const [adding, set] = useState(!categories.length);
  return (
    <div>
      <div className="pair">
        <label htmlFor="productCategory">Category</label>
        {!!categories.length && (
          <button
            type="button"
            className="catalogLink"
            onClick={() => set(!adding)}
          >
            {adding ? "Choose existing" : "+ New category"}
          </button>
        )}
      </div>
      {adding ? (
        <>
          <input name="createCategory" type="hidden" value="yes" />
          <input
            id="productCategory"
            required
            maxLength={180}
            name="category"
            placeholder="New category name"
          />
        </>
      ) : (
        <select
          id="productCategory"
          required
          name="category"
          defaultValue={value}
        >
          <option value="" disabled>
            Select a category
          </option>
          {categories.map((c) => (
            <option key={c.name}>{c.name}</option>
          ))}
        </select>
      )}
    </div>
  );
}
const empty = { name: "", choices: "" };
function initial(item: Product) {
  const rows = item.options || [];
  if (!rows.length) return [empty];
  return attrs(rows[0]).map(({ name }, i) => ({
    name,
    choices: [...new Set(rows.map((o) => attrs(o)[i].value))].join(", "),
  }));
}
const unique = (xs: string[]) =>
  new Set(xs.map((x) => x.toLowerCase())).size === xs.length;
export function combinations(groups: ReturnType<typeof initial>) {
  const names = groups.map((g) => g.name.trim());
  let rows: Attr[][] = [[]];
  if (!unique(names)) return "Use a different name for each option.";
  for (const [i, g] of groups.entries()) {
    const choices = g.choices
      .split(/[,，]/)
      .map((x) => x.trim())
      .filter(Boolean);
    if (!names[i] || !choices.length)
      return "Enter a name and at least one value for each option.";
    if ([names[i], ...choices].some((x) => x.length > 40 || /[|/]/.test(x)))
      return "Use up to 40 characters without / or | for each name and value.";
    if (!unique(choices))
      return "Remove duplicate values from " + names[i] + ".";
    if (rows.length * choices.length > 100)
      return "Use up to 100 combinations. Remove some values to continue.";
    rows = rows.flatMap((a) =>
      choices.map((value) => [...a, { name: names[i], value }]),
    );
  }
  return rows.some((r) => keyOf(r).length > 180)
    ? "Shorten values so each combination fits in 180 characters."
    : rows;
}
type Entry = { stock: string; image: string };
export function ProductOptions({ item }: { item: Product }) {
  const [mode, setMode] = useState(
    item.options?.length ? "custom" : item.variants ? "legacy" : "single",
  );
  const [groups, setGroups] = useState(() => initial(item));
  const [stock, setStock] = useState(String(item.stock));
  const [bulk, setBulk] = useState("");
  const [inventory, setInventory] = useState<Record<string, Entry>>(() =>
    Object.fromEntries(
      (item.options || []).map((r) => [
        optionName(r),
        { stock: String(r.stock), image: r.image },
      ]),
    ),
  );
  const result = combinations(groups);
  const rows =
    mode === "custom" && typeof result !== "string"
      ? result.map((attributes) => {
          const key = keyOf(attributes);
          const entry = Object.hasOwn(inventory, key)
            ? inventory[key]
            : { stock: "0", image: "" };
          return {
            kind: "",
            color: "",
            size: "",
            attributes,
            stock: Number(entry.stock),
            image: entry.image.trim(),
          };
        })
      : [];
  const total = rows.reduce((n, r) => n + r.stock, 0);
  function update(i: number, patch: Partial<typeof empty>) {
    setGroups(groups.map((g, j) => (i === j ? { ...g, ...patch } : g)));
  }
  return (
    <section className="variantBox">
      <h3>
        <Layers3 size={18} />
        Product options
      </h3>
      <div className="optionButtons">
        {[
          ["single", "Single product"],
          ["custom", "Custom options"],
          ...(item.variants ? [["legacy", "Shared stock"]] : []),
        ].map(([id, label]) => (
          <button
            type="button"
            key={id}
            aria-pressed={mode === id}
            onClick={() => setMode(id)}
          >
            {mode === id && <Check size={15} />}
            {label}
          </button>
        ))}
      </div>
      <input type="hidden" name="options" value={JSON.stringify(rows)} />
      {mode !== "custom" ? (
        <>
          {mode === "legacy" ? (
            <label>
              Existing choices · one per line
              <textarea name="variants" defaultValue={item.variants} />
            </label>
          ) : (
            <small>
              One item with a single stock count. Choose custom options if
              buyers need to select a version.
            </small>
          )}
          <label>
            Stock
            <input
              required
              type="number"
              name="stock"
              min="0"
              max="10000000"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
            />
          </label>
        </>
      ) : (
        <>
          <small>
            Name the choices buyers can make. Separate values with commas. Each
            combination shares the product price.
          </small>
          {groups.map((g, i) => (
            <div className="catalogGroup" key={i}>
              <div className="pair">
                <strong>Option {i + 1}</strong>
                {groups.length > 1 && (
                  <button
                    className="catalogLink"
                    type="button"
                    onClick={() => setGroups(groups.filter((_, j) => j !== i))}
                  >
                    Remove
                  </button>
                )}
              </div>
              <div className="catalogInputs">
                <label>
                  Option name
                  <input
                    required
                    maxLength={40}
                    value={g.name}
                    placeholder={i ? "Finish" : "Storage"}
                    onChange={(e) => update(i, { name: e.target.value })}
                  />
                </label>
                <label>
                  Values
                  <input
                    required
                    value={g.choices}
                    placeholder={i ? "Matte, Glossy" : "64 GB, 128 GB, 256 GB"}
                    onChange={(e) => update(i, { choices: e.target.value })}
                  />
                </label>
              </div>
            </div>
          ))}
          {groups.length < 8 && (
            <button
              type="button"
              className="catalogLink flex gap-1 items-center"
              onClick={() => setGroups([...groups, empty])}
            >
              <Plus size={16} />
              Add option
            </button>
          )}
          <input type="hidden" name="stock" value={total} />
          {typeof result === "string" ? (
            <>
              <input type="hidden" name="optionError" value={result} />
              <small role="status">{result}</small>
            </>
          ) : (
            <>
              <div className="pair">
                <strong>Stock by combination</strong>
                <small>
                  {rows.length} combinations · {total} units
                </small>
              </div>
              <small>
                New or renamed values start at zero. Check stock before saving.
                Leave photos blank to use the main image.
              </small>
              <div className="customOption">
                <input
                  aria-label="Units per combination"
                  placeholder="Units"
                  type="number"
                  min="0"
                  max="99999"
                  value={bulk}
                  onChange={(e) => setBulk(e.target.value)}
                />
                <button
                  type="button"
                  disabled={!/^\d{1,5}$/.test(bulk)}
                  onClick={() =>
                    setInventory({
                      ...inventory,
                      ...Object.fromEntries(
                        rows.map((r) => [
                          optionName(r),
                          { stock: bulk, image: r.image },
                        ]),
                      ),
                    })
                  }
                >
                  Apply to all
                </button>
              </div>
              <div className="stockRows">
                {rows.map((r) => {
                  const key = optionName(r);
                  const entry = Object.hasOwn(inventory, key)
                    ? inventory[key]
                    : { stock: "0", image: "" };
                  const change = (patch: Partial<Entry>) =>
                    setInventory({
                      ...inventory,
                      [key]: { ...entry, ...patch },
                    });
                  return (
                    <div key={key} className="catalogRow">
                      <label>
                        <span>{key}</span>
                        <input
                          aria-label={"Stock for " + key}
                          required
                          type="number"
                          min="0"
                          max="99999"
                          value={entry.stock}
                          onChange={(e) => change({ stock: e.target.value })}
                        />
                      </label>
                      <details open={!!entry.image}>
                        <summary>
                          Photo {entry.image ? "added" : "(optional)"}
                        </summary>
                        <input
                          aria-label={"Photo for " + key}
                          placeholder="https://…"
                          value={entry.image}
                          onChange={(e) => change({ image: e.target.value })}
                        />
                      </details>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
export function Selections({
  rows,
  current,
  pick,
  tr,
}: {
  rows: OptionRow[];
  current: OptionRow;
  pick: (v: OptionRow) => void;
  tr: (en: string, bn: string) => string;
}) {
  const selected = attrs(current);
  return (
    <div className="selections">
      {selected.map(({ name, value }, i) => {
        const choices = [...new Set(rows.map((r) => attrs(r)[i].value))];
        const translated: Record<string, string> = {
          "Product type": "ধরন",
          Color: "রং",
          Size: "সাইজ",
        };
        return (
          <fieldset key={name}>
            <legend>
              {Object.hasOwn(translated, name)
                ? tr(name, translated[name])
                : name}{" "}
              · <b>{value}</b>
            </legend>
            <div className="optionButtons">
              {choices.map((x) => {
                const matching = rows.filter(
                  (r) =>
                    r.stock &&
                    attrs(r)[i].value === x &&
                    selected
                      .slice(0, i)
                      .every((a, j) => attrs(r)[j].value === a.value),
                );
                const best =
                  matching.find((r) =>
                    attrs(r).every(
                      (a, j) => j <= i || a.value === selected[j].value,
                    ),
                  ) || matching[0];
                return (
                  <button
                    type="button"
                    key={x}
                    aria-pressed={value === x}
                    disabled={!best}
                    onClick={() => best && pick(best)}
                  >
                    {/^(color|colour|রং)$/i.test(name) && <Swatch name={x} />}
                    {x}
                    {value === x && <Check size={14} />}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
