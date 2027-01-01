"use client";
import { useEffect, useId, useState } from "react";
import { indiaStates, formatJobLocation } from "@/lib/vacancy.mjs";
const OTHER = "__custom__";
export function initialLocation(d = {}) {
  const mode =
    d.locationMode ||
    (d.location || d.city || d.state ? "legacy" : "structured");
  return {
    locationMode: mode,
    country: d.country || "India",
    state: d.state || "",
    district: d.district || "",
    city: d.city || "",
    location: d.location || "",
    customDistrict: !!d.customDistrict,
    customCity: false,
  };
}
export default function VacancyLocation({ value, onChange }) {
  const prefix = useId(),
    [search, setSearch] = useState(""),
    [result, setResult] = useState(null),
    [retry, setRetry] = useState(0);
  const state = indiaStates.find((s) => s.name === value.state),
    foreign = value.country !== "India",
    structured = value.locationMode === "structured";
  const stateId = state?.id || "",
    district = state?.districts.find((d) => d.name === value.district),
    districtId = district?.id || "";
  useEffect(() => {
    if (!structured || foreign || !stateId) return;
    const abort = new AbortController();
    fetch("/location-data/" + encodeURIComponent(stateId) + ".json", {
      signal: abort.signal,
    })
      .then((r) => {
        if (!r.ok) throw Error("Location list unavailable");
        return r.json();
      })
      .then((data) => setResult({ stateId, data }))
      .catch((e) => {
        if (e.name !== "AbortError") setResult({ stateId, error: true });
      });
    return () => abort.abort();
  }, [stateId, structured, foreign, retry]);
  const current = result?.stateId === stateId ? result : null;
  const all = (districtId && current?.data?.[districtId]) || [];
  const customDistrict =
    value.customDistrict || (!district && Boolean(value.district));
  const customCity =
    value.customCity ||
    (!all.includes(value.city) && Boolean(value.city) && !!current?.data);
  const filtered = search
    ? all.filter((x) => x.toLowerCase().includes(search.trim().toLowerCase()))
    : all;
  const displayed =
    value.city && all.includes(value.city) && !filtered.includes(value.city)
      ? [value.city, ...filtered]
      : filtered;
  const set = (patch) => onChange({ ...value, ...patch });
  return (
    <div className="vac-location">
      <label>
        Location type
        <select
          value={value.locationMode}
          onChange={(e) => {
            setSearch("");
            set({ locationMode: e.target.value });
          }}
        >
          <option value="structured">
            Specific country, state, district & city
          </option>
          <option value="remote">Remote / Online</option>
          <option value="pan-india">Pan India / Multiple locations</option>
          {value.locationMode === "legacy" && (
            <option value="legacy">Existing location (keep current)</option>
          )}
        </select>
      </label>
      {value.locationMode === "legacy" && (
        <>
          <p className="vac-hint">
            This vacancy has a previously entered location. Keep it or choose
            the structured selector above to update it.
          </p>
          <label>
            Location
            <input
              required
              value={value.location}
              onChange={(e) => set({ location: e.target.value })}
            />
          </label>
        </>
      )}
      {structured && (
        <>
          <div className="vac-grid">
            <label htmlFor={prefix + "country"}>
              Country <span className="required">*</span>
              <select
                id={prefix + "country"}
                value={foreign ? "other" : "India"}
                onChange={(e) => {
                  setSearch("");
                  set({
                    country: e.target.value === "India" ? "India" : "",
                    state: "",
                    district: "",
                    city: "",
                    customDistrict: false,
                    customCity: false,
                  });
                }}
              >
                <option value="India">India</option>
                <option value="other">Other country / Custom</option>
              </select>
            </label>
            {foreign && (
              <label>
                Country name <span className="required">*</span>
                <input
                  required
                  maxLength={120}
                  value={value.country}
                  onChange={(e) => set({ country: e.target.value })}
                />
              </label>
            )}
            {foreign ? (
              <label>
                State / Region <span className="required">*</span>
                <input
                  required
                  maxLength={120}
                  value={value.state}
                  onChange={(e) =>
                    set({ state: e.target.value, district: "", city: "" })
                  }
                />
              </label>
            ) : (
              <label>
                State / Union Territory <span className="required">*</span>
                <select
                  required
                  value={state?.name || ""}
                  onChange={(e) => {
                    setSearch("");
                    set({
                      state: e.target.value,
                      district: "",
                      city: "",
                      customDistrict: false,
                      customCity: false,
                    });
                  }}
                >
                  <option value="">Select state / UT</option>
                  <optgroup label="States (28)">
                    {indiaStates
                      .filter((s) => s.type === "State")
                      .map((s) => (
                        <option key={s.id}>{s.name}</option>
                      ))}
                  </optgroup>
                  <optgroup label="Union Territories (8)">
                    {indiaStates
                      .filter((s) => s.type === "Union Territory")
                      .map((s) => (
                        <option key={s.id}>{s.name}</option>
                      ))}
                  </optgroup>
                </select>
              </label>
            )}
            {foreign ? (
              <label>
                District / County <span className="required">*</span>
                <input
                  required
                  maxLength={120}
                  value={value.district}
                  onChange={(e) => set({ district: e.target.value, city: "" })}
                />
              </label>
            ) : (
              <label>
                District / administrative area{" "}
                <span className="required">*</span>
                <select
                  required
                  disabled={!state}
                  value={customDistrict ? OTHER : district?.name || ""}
                  onChange={(e) => {
                    setSearch("");
                    set({
                      district: e.target.value === OTHER ? "" : e.target.value,
                      customDistrict: e.target.value === OTHER,
                      city: "",
                      customCity: false,
                    });
                  }}
                >
                  <option value="">
                    {state ? "Select district" : "Choose a state first"}
                  </option>
                  {state?.districts.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                      {d.id.startsWith("urban-")
                        ? " (administrative unit)"
                        : ""}
                    </option>
                  ))}
                  <option value={OTHER}>Other / Custom district</option>
                </select>
              </label>
            )}
            {!foreign && customDistrict && (
              <label>
                Custom district name <span className="required">*</span>
                <input
                  required
                  maxLength={120}
                  value={value.district}
                  onChange={(e) => set({ district: e.target.value, city: "" })}
                />
              </label>
            )}
            {foreign || customDistrict ? (
              <label>
                City / Town 
                <input
                  required
                  maxLength={120}
                  value={value.city}
                  onChange={(e) => set({ city: e.target.value })}
                />
              </label>
            ) : (
              <div className="vac-city-field">
                <label>
                  City / Town / Locality 
                  <select
                    required
                    disabled={!district}
                    value={customCity ? OTHER : value.city || ""}
                    onChange={(e) =>
                      set({
                        city: e.target.value === OTHER ? "" : e.target.value,
                        customCity: e.target.value === OTHER,
                      })
                    }
                  >
                    <option value="">
                      {!district
                        ? "Choose district first"
                        : !current
                          ? "Loading localities…"
                          : "Select city / town"}
                    </option>
                    {displayed.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                    {value.city &&
                      !customCity &&
                      !displayed.includes(value.city) && (
                        <option>{value.city}</option>
                      )}
                    <option value={OTHER}>Other / Custom city</option>
                  </select>
                </label>
                {district && current?.data && !customCity && (
                  <label className="vac-city-search">
                    Search {all.length.toLocaleString("en-IN")} localities
                    <input
                      type="search"
                      value={search}
                      placeholder="Type city or town name"
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </label>
                )}
                {district && current?.error && (
                  <div className="vac-location-error" role="status">
                    List could not load.{" "}
                    <button
                      type="button"
                      className="text-link"
                      onClick={() => {
                        setResult(null);
                        setRetry((r) => r + 1);
                      }}
                    >
                      Retry
                    </button>{" "}
                    or select Other / Custom.
                  </div>
                )}
                {customCity && (
                  <label>
                    Custom city / town <span className="required">*</span>
                    <input
                      maxLength={120}
                      value={value.city}
                      onChange={(e) => set({ city: e.target.value })}
                    />
                  </label>
                )}
              </div>
            )}
          </div>
          <p className="vac-hint">
            Select a state first. Its districts appear immediately; the selected
            district then shows its cities, towns and localities. Use Other for
            a new or unlisted place.
          </p>
        </>
      )}
      <div className="vac-location-summary">
        <strong>Selected location</strong>
        <span>
          {value.locationMode === "legacy"
            ? value.location || "Not selected"
            : formatJobLocation({ ...value, location: "" })}
        </span>
      </div>
    </div>
  );
}
