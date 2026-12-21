import { useRef, useState, useEffect } from "react";
import { MapPin, MapPinned, LocateFixed, X } from "lucide-react";
export const digits = (s: string) =>
  s.replace(/[০-৯]/g, (c) => String(c.charCodeAt(0) - 2534));
export function voiceFields(raw: string) {
  const v = digits(raw).replace(/(\d)[\s-]+(?=\d)/g, "$1");
  const phone = v.match(/01[3-9]\d{8}/)?.[0];
  const name = v
    .split(/(?:phone|mobile|ফোন|মোবাইল|01\d{9})/i)[0]
    .replace(/^(my name is|name|আমার নাম|নাম)\s*/i, "")
    .replace(/[ ,।.]+$/, "");
  const address =
    v.split(/(?:address|ঠিকানা)\s*/i)[1] || v.split(phone || "~~~")[1];
  return {
    name: phone ? name : "",
    phone,
    address: address?.replace(/^[, :]+/, ""),
  };
}
export function detect(v: string) {
  const parts = v
    .replace(/[, ]+(bangladesh|বাংলাদেশ)\s*$/i, "")
    .split(/[,،\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
  const inside =
    /\bdhaka\b|ঢাকা/i.test(parts.at(-1) || "") &&
    !/savar|সাভার|কেরানীগঞ্জ|keraniganj|ashulia|আশুলিয়া|dhamrai|ধামরাই/i.test(v);
  const thana =
    v.match(
      /baridhara dohs|dhanmondi|ধানমন্ডি|মিরপুর|mirpur|uttara|উত্তরা|gulshan|গুলশান|banani|বনানী|বারিধারা/i,
    )?.[0] ||
    parts.at(-2) ||
    "";
  return {
    district: inside ? "Dhaka" : parts.at(-1) || "",
    thana,
    zone: inside ? "inside" : "outside",
  };
}
type Point = [number, number];
function project([lat, lng]: Point, z: number): Point {
  const n = 256 * 2 ** z;
  return [
    ((lng + 180) / 360) * n,
    ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n,
  ];
}
function unproject(x: number, y: number, z: number): Point {
  const n = 256 * 2 ** z;
  return [
    (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI,
    (x / n) * 360 - 180,
  ];
}
export function LocationPicker({
  tr,
  update,
  address,
  pin,
  setPin,
  pending,
}: {
  tr: (a: string, b: string) => string;
  update: (a: string) => void;
  address: string;
  pin?: Point;
  setPin: (p?: Point) => void;
  pending: (b: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    latest = useRef(address),
    drag = useRef<number[]>([]),
    request = useRef(0);
  latest.current = address;
  const [pos, center] = useState<Point>([23.8103, 90.4125]),
    [z, zoom] = useState(15),
    [saved, save] = useState(""),
    [msg, say] = useState(""),
    [failed, fail] = useState(false);
  const [x, y] = project(pos, z);
  const [open, opened] = useState(false);
  const tiles = [];
  for (let a = Math.floor(x / 256) - 2; a <= Math.floor(x / 256) + 2; a++)
    for (let b = Math.floor(y / 256) - 1; b <= Math.floor(y / 256) + 1; b++) {
      tiles.push(
        <img
          draggable={false}
          key={[a, b, z].join()}
          alt=""
          style={{
            left: "calc(50% + " + (a * 256 - x) + "px)",
            top: "calc(50% + " + (b * 256 - y) + "px)",
          }}
          src={
            "https://tile.openstreetmap.org/" + z + "/" + a + "/" + b + ".png"
          }
          onError={() => fail(true)}
        />,
      );
    }
  async function select(p: Point) {
    const id = ++request.current;
    center(p);
    setPin([+p[0].toFixed(6), +p[1].toFixed(6)]);
    const original = latest.current;
    pending(true);
    if (dialog.current?.open) dialog.current.close();
    say(tr("Finding address…", "ঠিকানা খোঁজা হচ্ছে…"));
    try {
      const r = await fetch(
        "https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=en&lat=" +
          p[0] +
          "&lon=" +
          p[1],
        { signal: AbortSignal.timeout(9000) },
      );
      const a = (await r.json()).address;
      if (!a || id !== request.current) {
        if (!a) throw Error();
        return;
      }
      const place = [
        ...new Set(
          [
            a.house_number,
            a.road,
            a.neighbourhood,
            a.suburb,
            a.village,
            a.town,
            a.city || a.state_district || a.county || a.state,
          ].filter(Boolean),
        ),
      ].join(", ");
      if (!place) throw Error();
      if (
        latest.current !== original ||
        (original.trim() && original !== saved)
      ) {
        say(
          tr(
            "Pin saved. Your typed address was kept. Check it against the pin.",
            "পিন সংরক্ষিত। আপনার লেখা ঠিকানা পিনের সঙ্গে মিলিয়ে নিন।",
          ),
        );
        return;
      }
      update(place);
      save(place);
      say("");
    } catch {
      if (id === request.current)
        say(
          tr(
            "Pin saved. Please type or verify the street address.",
            "পিন সংরক্ষিত। রাস্তার ঠিকানা লিখুন বা মিলিয়ে নিন।",
          ),
        );
    } finally {
      if (id === request.current) pending(false);
    }
  }
  const locate = (map = false) => {
    const id = ++request.current;
    pending(true);
    const error = () => {
      if (id === request.current) pending(false);
      if (id === request.current)
        say(
          tr(
            "Location unavailable. Check GPS and permission, choose on the map or type your address.",
            "লোকেশন পাওয়া যায়নি। জিপিএস চালু করুন, ম্যাপে বাছুন বা লিখুন।",
          ),
        );
    };
    if (!navigator.geolocation) return error();
    say(tr("Locating…", "অবস্থান খোঁজা হচ্ছে…"));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (id !== request.current) return;
        const p: Point = [coords.latitude, coords.longitude];
        if (map) {
          center(p);
          zoom(17);
          pending(false);
          say("");
        } else select(p);
      },
      error,
      { timeout: 10000, enableHighAccuracy: true },
    );
  };
  useEffect(
    () => () => {
      request.current++;
    },
    [],
  );
  return (
    <>
      <div className="mapButtons">
        <button type="button" className="secondary" onClick={() => locate()}>
          <MapPin />
          {tr("Use my current location", "বর্তমান অবস্থান")}
        </button>
        <button
          type="button"
          onClick={() => {
            request.current++;
            pending(false);
            say("");
            drag.current = [];
            if (pin) center(pin);
            fail(false);
            opened(true);
            dialog.current?.showModal();
          }}
        >
          <MapPinned />
          {tr("Choose on the map", "ম্যাপ থেকে বাছুন")}
        </button>
        {pin && (
          <button
            type="button"
            className="underline"
            onClick={() => {
              request.current++;
              setPin(undefined);
              pending(false);
              save("");
              say("");
            }}
          >
            {tr("Remove location", "লোকেশন সরান")}
          </button>
        )}
      </div>
      {pin && (
        <div className="selectedPin">
          <MapPin size={16} />
          <b>{tr("Delivery pin", "ডেলিভারি পিন")}</b>
          <a
            target="_blank"
            rel="noreferrer"
            href={
              "https://www.google.com/maps/search/?api=1&query=" + pin.join(",")
            }
          >
            {pin.join(", ")}
          </a>
        </div>
      )}
      <small role="status">
        {msg ||
          (saved
            ? tr(
                "Check your address and add your house number.",
                "ঠিকানা মিলিয়ে বাড়ির নম্বর দিন। ",
              )
            : tr(
                "Optional. OpenStreetMap looks up the address. Your pin is shared with the shop when you order.",
                "ঐচ্ছিক। OpenStreetMap দিয়ে ঠিকানা খোঁজা হয়। অর্ডার করলে দোকান আপনার পিন পাবে।",
              ))}
      </small>
      <dialog
        className="pinBox"
        ref={dialog}
        aria-label="Delivery map"
        onClose={() => {
          opened(false);
          drag.current = [];
        }}
        onCancel={() => {
          request.current++;
          pending(false);
          say("");
        }}
      >
        <div className="pair">
          <b>
            {tr(
              "Tap to place the pin or drag the map",
              "পিন বসাতে ম্যাপে চাপুন বা ম্যাপ টেনে নিন",
            )}
          </b>
          <button
            type="button"
            aria-label="Close"
            onClick={() => {
              request.current++;
              pending(false);
              say("");
              dialog.current?.close();
            }}
          >
            <X />
          </button>
        </div>
        <div
          className="tileMap"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key.startsWith("Arrow")) {
              e.preventDefault();
              center(
                unproject(
                  x +
                    (e.key === "ArrowRight"
                      ? 50
                      : e.key === "ArrowLeft"
                        ? -50
                        : 0),
                  y +
                    (e.key === "ArrowDown"
                      ? 50
                      : e.key === "ArrowUp"
                        ? -50
                        : 0),
                  z,
                ),
              );
            }
          }}
          onPointerDown={(e) => {
            if (
              !e.isPrimary ||
              e.button !== 0 ||
              (e.target as Element).closest("button,a,.mapTools")
            )
              return;
            request.current++;
            pending(false);
            say("");
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = [x, y, e.clientX, e.clientY, e.pointerId, 0];
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (d[4] !== e.pointerId) return;
            const dx = e.clientX - d[2],
              dy = e.clientY - d[3];
            if (!d[5] && Math.hypot(dx, dy) < 6) return;
            d[5] = 1;
            center(unproject(d[0] - dx, d[1] - dy, z));
          }}
          onPointerUp={(e) => {
            const d = drag.current;
            if (d[4] !== e.pointerId) return;
            drag.current = [];
            if (d[5]) return;
            const r = e.currentTarget.getBoundingClientRect();
            center(
              unproject(
                d[0] + e.clientX - r.left - r.width / 2,
                d[1] + e.clientY - r.top - r.height / 2,
                z,
              ),
            );
          }}
          onPointerCancel={() => {
            drag.current = [];
          }}
        >
          {open && tiles}
          <svg width="38" height="46" viewBox="0 0 38 46" aria-hidden="true">
            <path
              fill="#e74c1c"
              stroke="white"
              strokeWidth="2"
              d="M19 44 Q2 26 2 18 A17 17 0 1 1 36 18 Q36 26 19 44Z"
            />
            <circle cx="19" cy="18" r="6" fill="white" />
          </svg>
          <div className="mapTools" onPointerDown={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => zoom(Math.min(19, z + 1))}>
              +
            </button>
            <button type="button" onClick={() => zoom(Math.max(6, z - 1))}>
              −
            </button>
            <button
              type="button"
              aria-label="Locate"
              onClick={() => locate(true)}
            >
              <LocateFixed />
            </button>
          </div>
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
          >
            © OpenStreetMap contributors
          </a>
        </div>
        <output className="pinReadout">
          <MapPin size={16} />
          {pos.map((n) => n.toFixed(6)).join(", ")}
        </output>
        {(msg || failed) && (
          <small>
            {msg ||
              tr(
                "Map tiles unavailable. Type your address instead.",
                "ম্যাপ পাওয়া যায়নি। ঠিকানা লিখুন।",
              )}
          </small>
        )}
        <div className="pair">
          <button
            type="button"
            onClick={() => {
              request.current++;
              pending(false);
              say("");
              dialog.current?.close();
            }}
          >
            {tr("Cancel", "বাতিল")}
          </button>
          <button type="button" className="primary" onClick={() => select(pos)}>
            {tr("Use this place", "এই স্থান বাছুন")}
          </button>
        </div>
      </dialog>
    </>
  );
}
