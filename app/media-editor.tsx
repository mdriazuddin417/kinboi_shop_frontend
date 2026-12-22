import { useEffect, useRef, useState } from "react";
import { Images, Upload, Plus, Trash2 } from "lucide-react";
import type { Product, ProductMedia } from "../shared";
import { api } from "./ui";

const photos = "image/jpeg,image/png,image/webp,image/gif,image/avif";
const videos = "video/mp4,video/webm,video/quicktime";
const limit = 20;

async function upload(file: File, signal: AbortSignal): Promise<ProductMedia> {
  const type = file.type.startsWith("video/") ? "video" : "image";
  if (!(type === "image" ? photos : videos).split(",").includes(file.type))
    throw Error("Choose a supported image or video.");
  const { endpoint, fields } = await api("signUpload", { type });
  const data = new FormData();
  for (const [key, value] of Object.entries(fields))
    data.append(key, String(value));
  data.append("file", file);
  const response = await fetch(endpoint, {
    method: "POST",
    body: data,
    signal,
  });
  const result = await response.json();
  if (!response.ok || !result.secure_url || result.resource_type !== type)
    throw Error(result.error?.message || "Cloudinary upload failed.");
  return {
    type,
    url:
      type === "video"
        ? result.secure_url.replace(/\.mov$/i, ".mp4")
        : result.secure_url,
  };
}

export function MediaPreview({
  item,
  label,
}: {
  item: ProductMedia;
  label: string;
}) {
  const [failed, setFailed] = useState(false);
  const url = item.url.trim();
  if (!url) return <Images aria-hidden size={26} />;
  if (failed || !/^(https:\/\/|\/products\/\d+\.webp$)/.test(url))
    return <small>Preview unavailable</small>;
  return item.type === "video" ? (
    <video
      src={url}
      aria-label={label}
      controls
      playsInline
      preload="metadata"
      onError={() => setFailed(true)}
    />
  ) : (
    <img src={url} alt={label} loading="lazy" onError={() => setFailed(true)} />
  );
}

export function MediaEditor({
  product,
  setUploading,
}: {
  product: Product;
  setUploading: (value: boolean) => void;
}) {
  const [items, setItems] = useState<ProductMedia[]>(() => [
    { type: "image", url: product.image },
    ...(product.media || []),
  ]);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      controller.current?.abort();
      setUploading(false);
    },
    [setUploading],
  );

  async function pick(files: File[], index?: number) {
    if (!files.length) return;
    const { signal } = (controller.current = new AbortController());
    setUploading(true);
    setError("");
    const next = [...items];
    const errors: string[] = [];
    try {
      for (const [i, file] of files.entries()) {
        if (signal.aborted) return;
        const type = file.type.startsWith("video/") ? "video" : "image";
        const target =
          index ??
          next.findIndex((item) => !item.url.trim() && item.type === type);
        if (target === -1 && next.length >= limit) {
          errors.push("The gallery holds up to 20 files, including the cover.");
          break;
        }
        setProgress(`Uploading ${i + 1} of ${files.length} · ${file.name}`);
        try {
          if (target === 0 && type !== "image")
            throw Error("The cover must be an image.");
          const uploaded = await upload(file, signal);
          next[target === -1 ? next.length : target] = uploaded;
          setItems([...next]);
        } catch (e) {
          errors.push(file.name + " · " + (e as Error).message);
        }
      }
    } finally {
      if (!signal.aborted) {
        setError(errors.join(" "));
        setUploading(false);
        setProgress("");
      }
    }
  }

  return (
    <fieldset className="variantBox mediaEditor" disabled={!!progress}>
      <h3>
        <Images size={18} /> Product media
      </h3>
      <small>
        Choose up to 20 files or paste links. The cover image appears in
        listings and the cart.
      </small>
      <div className="optionButtons">
        <label className="filePicker">
          <Upload size={16} /> Upload images or videos
          <input
            type="file"
            multiple
            accept={photos + "," + videos}
            onChange={(e) => {
              void pick(Array.from(e.target.files || []));
              e.target.value = "";
            }}
          />
        </label>
        {(["image", "video"] as const).map((type) => (
          <button
            key={type}
            type="button"
            disabled={items.length >= limit}
            onClick={() => setItems([...items, { type, url: "" }])}
          >
            <Plus size={15} />
            {type === "image" ? "Image link" : "Video link"}
          </button>
        ))}
      </div>
      {progress && <p role="status">{progress}</p>}
      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}
      <input
        type="hidden"
        name="media"
        value={JSON.stringify(items.slice(1))}
      />
      {items.map((item, i) => {
        const label =
          i === 0
            ? "Cover image"
            : (item.type === "image" ? "Image " : "Video ") + (i + 1);
        return (
          <div key={i} className="mediaRow">
            <div className="mediaPreview">
              <MediaPreview
                key={item.url + item.type}
                item={item}
                label={label}
              />
            </div>
            <div className="grid gap-2 min-w-0">
              <label className="grid gap-1">
                {label} URL
                <input
                  name={i === 0 ? "image" : undefined}
                  required
                  maxLength={800}
                  placeholder={
                    item.type === "image"
                      ? "https://… or /products/0.webp"
                      : "https://…"
                  }
                  value={item.url}
                  onChange={(e) =>
                    setItems(
                      items.map((x, j) =>
                        j === i ? { ...x, url: e.target.value } : x,
                      ),
                    )
                  }
                />
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <label className="filePicker">
                  <Upload size={14} /> {item.url ? "Replace" : "Upload"}
                  <input
                    type="file"
                    aria-label={"Upload for " + label}
                    accept={item.type === "image" ? photos : videos}
                    onChange={(e) => {
                      void pick(Array.from(e.target.files || []), i);
                      e.target.value = "";
                    }}
                  />
                </label>
                {i > 0 && item.type === "image" && item.url && (
                  <button
                    type="button"
                    className="catalogLink"
                    onClick={() => {
                      const next = [...items];
                      next[0] = item;
                      if (items[0].url.trim()) next[i] = items[0];
                      else next.splice(i, 1);
                      setItems(next);
                    }}
                  >
                    Make cover
                  </button>
                )}
                {i > 0 && (
                  <button
                    type="button"
                    className="flex items-center gap-1 text-red-600"
                    aria-label={"Remove " + label}
                    onClick={() => setItems(items.filter((_, j) => i !== j))}
                  >
                    <Trash2 size={14} /> Remove
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
      <small>
        Saving deletes replaced or removed uploads from Cloudinary when no other
        listing or promotion uses them.
      </small>
    </fieldset>
  );
}
