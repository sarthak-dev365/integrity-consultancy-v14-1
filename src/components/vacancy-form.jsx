"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clipboard,
  MapPin,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { Fields, readFields, action, Feedback } from "./forms";
import VacancyLocation, { initialLocation } from "./vacancy-location";
import {
  vacancyCategories,
  vacancyTypes,
  teachingModes,
  salaryKinds,
  salaryUnits,
  roundKinds,
  roundModes,
  jobOptions,
  subjectsForJob,
  categoriesForJob,
  vacancySelections,
  vacancyLocation,
  vacancySalary,
  vacancyRounds,
  vacancyShareText,
  modesForJob,
  roundsForJob,
  contactForJob,
  vacancyModes,
} from "@/lib/vacancy.mjs";

const OTHER = "__other__";
function MultiChoice({ label, options, values, onChange, required = true }) {
  const [search, setSearch] = useState(""),
    [other, setOther] = useState(false),
    [custom, setCustom] = useState("");
  const visible = options.filter((x) =>
    x.toLowerCase().includes(search.toLowerCase()),
  );
  function add() {
    const name = custom.trim();
    if (
      name &&
      name.toLowerCase() !== "other" &&
      !values.some((x) => x.toLowerCase() === name.toLowerCase()) &&
      values.length < 20
    ) {
      onChange([...values, name]);
      setCustom("");
      setOther(false);
    }
  }
  return (
    <div className="vac-multi">
      <span className="vac-label">
        {label} {required && <span className="required">*</span>}
      </span>
      <div className="vac-chips">
        {values.length ? (
          values.map((v) => (
            <button
              type="button"
              className="vac-chip"
              key={v}
              onClick={() => onChange(values.filter((x) => x !== v))}
              aria-label={"Remove " + v}
            >
              {v}
              <X size={13} />
            </button>
          ))
        ) : (
          <span className="muted">Nothing selected</span>
        )}
      </div>
      <details className="vac-picker">
        <summary>
          Choose {label.toLowerCase()} <span>{values.length} selected</span>
        </summary>
        <div className="vac-picker-body">
          <input
            type="search"
            placeholder={"Search " + label.toLowerCase()}
            aria-label={"Search " + label}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="vac-choice-list">
            {visible.map((v) => (
              <label className="check" key={v}>
                <input
                  type="checkbox"
                  checked={values.includes(v)}
                  disabled={!values.includes(v) && values.length >= 20}
                  onChange={(e) =>
                    onChange(
                      e.target.checked
                        ? [...values, v]
                        : values.filter((x) => x !== v),
                    )
                  }
                />
                {v}
              </label>
            ))}
          </div>
          <button
            type="button"
            className="btn outline sm"
            onClick={() => setOther((v) => !v)}
          >
            <Plus size={15} /> Other / Custom
          </button>
          {other && (
            <div className="vac-custom">
              <label>
                Custom {label.toLowerCase()}
                <input
                  maxLength={120}
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      add();
                    }
                  }}
                />
              </label>
              <button
                className="btn navy sm"
                type="button"
                disabled={!custom.trim() || values.length >= 20}
                onClick={add}
              >
                Add
              </button>
            </div>
          )}
        </div>
      </details>
    </div>
  );
}
function SingleOption({ label, value, options, onChange }) {
  const [custom, setCustom] = useState(
    Boolean(value && !options.includes(value)),
  );
  return (
    <div>
      <label>
        {label}
        <select
          value={custom ? OTHER : value}
          onChange={(e) => {
            const is = e.target.value === OTHER;
            setCustom(is);
            onChange(is ? "" : e.target.value);
          }}
        >
          <option value="">Select {label.toLowerCase()}</option>
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
          <option value={OTHER}>Other / Custom</option>
        </select>
      </label>
      {custom && (
        <label>
          Custom {label.toLowerCase()}
          <input
            required
            maxLength={120}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        </label>
      )}
    </div>
  );
}
const steps = [
  "Role & subjects",
  "Location & salary",
  "Eligibility & selection",
  "Review & publish",
];
const special = new Set([
  "category",
  "subject",
  "location",
  "city",
  "state",
  "type",
  "teachingMode",
  "salary",
  "salaryPeriod",
  "experience",
]);
export default function VacancyForm({
  fields,
  initial = {},
  initialStatus = "draft",
  id,
  after,
  siteUrl,
}) {
  const router = useRouter(),
    formRef = useRef(null),
    ref = useRef(null);
  const [step, setStep] = useState(0),
    [advanced, setAdvanced] = useState(false),
    [feedback, setFeedback] = useState(null),
    [busy, setBusy] = useState(false),
    [preview, setPreview] = useState(null),
    [status, setStatus] = useState(initialStatus);
  const cats = jobOptions(
      fields.find((f) => f.name === "category")?.options,
      vacancyCategories,
    ),
    subs = jobOptions(fields.find((f) => f.name === "subject")?.options);
  const [categories, setCategories] = useState(() => categoriesForJob(initial)),
    [subjects, setSubjects] = useState(() => subjectsForJob(initial));
  const [location, setLocation] = useState(() => initialLocation(initial)),
    [type, setType] = useState(initial.type || ""),
    [modes, setModes] = useState(() => modesForJob(initial));
  const [salaryMode, setSalaryMode] = useState(
      initial.salaryMode || (initial.salary ? "Custom" : "Negotiable"),
    ),
    [salaryMin, setSalaryMin] = useState(initial.salaryMin ?? ""),
    [salaryMax, setSalaryMax] = useState(initial.salaryMax ?? ""),
    [salaryUnit, setSalaryUnit] = useState(initial.salaryUnit || "LPA");
  const [experiencePolicy, setExperiencePolicy] = useState(
    initial.experiencePolicy || "Minimum",
  );
  const [rounds, setRounds] = useState(() =>
      roundsForJob(initial).map((r, i) => ({ ...r, key: i })),
    ),
    counter = useRef(rounds.length);
  const fieldsFor = (names) => fields.filter((f) => names.includes(f.name));
  const basic = fieldsFor([
    "title",
    "positions",
    "institution",
    "brandType",
    "confidential",
    "urgent",
    "featured",
  ]);
  const extended = fieldsFor([
    "qualification",
    "joiningWindow",
    "joining",
    "accommodation",
    "food",
    "noticeText",
    "expiry",
    "description",
  ]);
  function payload() {
    const data = readFields(
      formRef.current,
      fields.filter((f) => !special.has(f.name)),
    );
    const fd = new FormData(formRef.current);
    return {
      ...data,
      categories,
      subjects,
      customCategories: categories.filter((x) => !cats.includes(x)),
      customSubjects: subjects.filter((x) => !subs.includes(x)),
      ...location,
      type,
      workModes: modes,
      customEmploymentType: !!type && !vacancyTypes.includes(type),
      customTeachingModes: modes.filter((x) => !teachingModes.includes(x)),
      salaryMode,
      salaryMin,
      salaryMax,
      salaryUnit,
      salary: fd.get("salary") || "",
      salaryPeriod: fd.get("salaryPeriod") || "",
      experiencePolicy,
      experience: experiencePolicy === "Any" ? "0" : fd.get("experience") || "",
      eligibility: fd.get("eligibility") || "",
      responsibilities: fd.get("responsibilities") || "",
      applicationWhatsapp: fd.get("applicationWhatsapp") || "",
      selectionRounds: rounds.map(({ kind, mode, name, note }) => ({
        kind,
        mode,
        name,
        note,
      })),
    };
  }
  function go(next) {
    setFeedback(null);
    setStep(next);
    requestAnimationFrame(() =>
      ref.current?.scrollIntoView({ block: "start", behavior: "smooth" }),
    );
  }
  function validateStep() {
    const panel = formRef.current.querySelector(
      '[data-vac-step="' + step + '"]',
    );
    // for (const el of panel.querySelectorAll("input,select,textarea")) {
    //   if (!el.disabled && !el.checkValidity()) {
    //     el.reportValidity();
    //     throw Error("Complete the highlighted field.");
    //   }
    // }
    const data = payload();
    if (step === 0) {
      vacancySelections(data, fields);
      vacancyModes(data);
    }
    if (step === 1) {
      vacancyLocation(data);
      vacancySalary(data);
    }
    if (step === 2) vacancyRounds(data);
    return data;
  }
  function next() {
    try {
      const data = validateStep();
      if (step === 2) {
        const selections = vacancySelections(data, fields),
          place = vacancyLocation(data),
          salary = vacancySalary(data);
        setPreview({
          ...data,
          ...selections,
          ...place,
          ...salary,
          workModes: vacancyModes(data),
          selectionRounds: vacancyRounds(data),
        });
      }
      go(step + 1);
    } catch (e) {
      setFeedback({ message: e.message, error: true });
    }
  }
  async function save(e) {
    e.preventDefault();
    if (step < 3) {
      next();
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await action(id ? "admin-update" : "admin-create", {
        kind: "job",
        id,
        data: payload(),
        status,
      });
      router.refresh();
      after?.();
    } catch (e) {
      setFeedback({ message: e.message, error: true });
    } finally {
      setBusy(false);
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(
        vacancyShareText({ data: preview, title: preview.title }, siteUrl),
      );
      setFeedback({ message: "Vacancy message copied." });
    } catch {
      setFeedback({
        message: "Copy unavailable. Select the message text and copy manually.",
        error: true,
      });
    }
  }
  const roundUpdate = (key, patch) =>
    setRounds((old) =>
      old.map((r) => (r.key === key ? { ...r, ...patch } : r)),
    );
  return (
    <form
      className="form-stack vacancy-form"
      ref={formRef}
      onSubmit={save}
      noValidate
    >
      <div className="vac-form-head" ref={ref}>
        <div>
          <h3>{id ? "Edit vacancy" : "Create a professional vacancy"}</h3>
          <p className="muted">
            Complete the essential fields first. Review before you publish.
          </p>
        </div>
        <div className="vac-mode">
          <button
            type="button"
            className={!advanced ? "is-active" : ""}
            onClick={() => setAdvanced(false)}
          >
            Quick posting
          </button>
          <button
            type="button"
            className={advanced ? "is-active" : ""}
            onClick={() => setAdvanced(true)}
          >
            Advanced
          </button>
        </div>
      </div>
      <nav className="vac-steps" aria-label="Vacancy steps">
        {steps.map((label, i) => (
          <button
            key={label}
            type="button"
            disabled={i > step}
            className={i === step ? "current" : i < step ? "complete" : ""}
            aria-current={i === step ? "step" : undefined}
            onClick={() => go(i)}
          >
            <span>{i < step ? <Check size={14} /> : i + 1}</span>
            {label}
          </button>
        ))}
      </nav>
      <section className="vac-section" data-vac-step="0" hidden={step !== 0}>
        <h3>Basic vacancy information</h3>
        <Fields fields={basic} initial={initial} />
        <div className="vac-grid">
          <MultiChoice
            label="Subjects"
            options={subs}
            values={subjects}
            onChange={setSubjects}
          />
          <MultiChoice
            label="Categories / exam levels"
            options={cats}
            values={categories}
            onChange={setCategories}
          />
          <SingleOption
            label="Employment type"
            options={vacancyTypes}
            value={type}
            onChange={setType}
          />
          <MultiChoice
            label="Teaching modes"
            options={teachingModes}
            values={modes}
            onChange={setModes}
            required={false}
          />
        </div>
      </section>
      <section className="vac-section" data-vac-step="1" hidden={step !== 1}>
        <h3>
          <MapPin size={19} /> Job location
        </h3>
        <VacancyLocation value={location} onChange={setLocation} />
        <div className="vac-separator" />
        <h3>Compensation</h3>
        <div className="vac-grid">
          <label>
            Salary disclosure
            <select
              value={salaryMode}
              onChange={(e) => setSalaryMode(e.target.value)}
            >
              {salaryKinds.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          {!["Custom", "Negotiable", "Not disclosed"].includes(salaryMode) && (
            <label>
              Salary unit
              <select
                value={salaryUnit}
                onChange={(e) => setSalaryUnit(e.target.value)}
              >
                {salaryUnits.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          )}
          {["Fixed", "Range", "Starting from"].includes(salaryMode) && (
            <label>
              {salaryMode === "Range" ? "Minimum" : "Amount"}
              <input
                type="number"
                required
                min="0.01"
                max="1000000000"
                step="0.01"
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
              />
            </label>
          )}
          {["Range", "Up to"].includes(salaryMode) && (
            <label>
              Maximum
              <input
                type="number"
                required
                min="0.01"
                max="1000000000"
                step="0.01"
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
              />
            </label>
          )}
          {salaryMode === "Custom" && (
            <>
              <label>
                Custom salary text
                <input
                  name="salary"
                  maxLength={500}
                  defaultValue={initial.salary || ""}
                  placeholder="e.g. Up to 25 LPA"
                />
              </label>
              <label>
                Salary period
                <select
                  name="salaryPeriod"
                  defaultValue={initial.salaryPeriod || ""}
                >
                  <option value="">Included in salary text</option>
                  <option>Monthly</option>
                  <option>Annually</option>
                  <option>Negotiable</option>
                </select>
              </label>
            </>
          )}
        </div>
      </section>
      <section className="vac-section" data-vac-step="2" hidden={step !== 2}>
        <h3>Faculty eligibility</h3>
        <div className="vac-grid">
          <label>
            Experience requirement
            <select
              value={experiencePolicy}
              onChange={(e) => setExperiencePolicy(e.target.value)}
            >
              <option>Minimum</option>
              <option>Any</option>
            </select>
          </label>
          <label>
            Minimum years
            <input
              disabled={experiencePolicy === "Any"}
              name="experience"
              type="number"
              min="0"
              max="80"
              step="1"
              defaultValue={initial.experience || ""}
              placeholder="e.g. 4"
            />
          </label>
          <label className="vac-wide">
            Eligibility / preferred background
            <textarea
              name="eligibility"
              rows={3}
              maxLength={2000}
              defaultValue={initial.eligibility || ""}
              placeholder="e.g. IIT/NIT qualification or branded institute experience"
            />
          </label>
        </div>
        <Fields
          fields={extended.filter((f) =>
            [
              "qualification",
              "joiningWindow",
              "expiry",
              "description",
            ].includes(f.name),
          )}
          initial={initial}
        />
        <h3>Selection process</h3>
        <p className="vac-hint">
          Add the actual rounds in order. Written and demo can have different
          modes.
        </p>
        {rounds.map((r, i) => (
          <div className="vac-round" key={r.key}>
            <div className="vac-round-head">
              <strong>Round {i + 1}</strong>
              <button
                type="button"
                className="icon-btn red"
                aria-label={"Remove round " + (i + 1)}
                onClick={() =>
                  setRounds((old) => old.filter((x) => x.key !== r.key))
                }
              >
                <Trash2 size={17} />
              </button>
            </div>
            <div className="vac-grid">
              <label>
                Round
                <select
                  value={r.kind}
                  onChange={(e) =>
                    roundUpdate(r.key, { kind: e.target.value, name: "" })
                  }
                >
                  {roundKinds.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Mode
                <select
                  value={r.mode}
                  onChange={(e) => roundUpdate(r.key, { mode: e.target.value })}
                >
                  {roundModes.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              {r.kind === "Other" && (
                <label>
                  Custom round
                  <input
                    required
                    maxLength={120}
                    value={r.name}
                    onChange={(e) =>
                      roundUpdate(r.key, { name: e.target.value })
                    }
                  />
                </label>
              )}
              <label className="vac-wide">
                Round instructions (optional)
                <input
                  maxLength={500}
                  value={r.note}
                  onChange={(e) => roundUpdate(r.key, { note: e.target.value })}
                />
              </label>
            </div>
          </div>
        ))}
        <button
          type="button"
          className="btn outline sm"
          disabled={rounds.length >= 10}
          onClick={() => {
            const key = counter.current++;
            setRounds((old) => [
              ...old,
              {
                key,
                kind: "Written test",
                mode: "Offline",
                name: "",
                note: "",
              },
            ]);
          }}
        >
          <Plus size={16} /> Add selection round
        </button>
        <details className="vac-advanced" open={advanced || undefined}>
          <summary>Additional details & application options</summary>
          <Fields
            fields={extended.filter(
              (f) =>
                ![
                  "qualification",
                  "joiningWindow",
                  "expiry",
                  "description",
                ].includes(f.name),
            )}
            initial={initial}
          />
          <div className="vac-grid">
            <label className="vac-wide">
              Responsibilities
              <textarea
                name="responsibilities"
                rows={3}
                maxLength={4000}
                defaultValue={initial.responsibilities || ""}
              />
            </label>
            <label>
              Public WhatsApp number (optional)
              <input
                name="applicationWhatsapp"
                type="tel"
                maxLength={20}
                defaultValue={contactForJob(initial)}
                placeholder="10-digit Indian number"
              />
            </label>
          </div>
        </details>
      </section>
      <section className="vac-section" data-vac-step="3" hidden={step !== 3}>
        <h3>Review vacancy</h3>
        {preview && (
          <>
            <div className="vac-preview">
              <div className="vac-preview-top">
                <strong>{preview.title}</strong>
                {preview.urgent && (
                  <span className="pill urgent">Urgent hiring</span>
                )}
              </div>
              <pre>
                {vacancyShareText(
                  { title: preview.title, data: preview },
                  siteUrl,
                )}
              </pre>
              <button className="btn outline sm" type="button" onClick={copy}>
                <Clipboard size={16} /> Copy WhatsApp post
              </button>
            </div>
            <p className="vac-hint">
              A public application URL is added automatically when sharing a
              saved, published vacancy.
            </p>
          </>
        )}
        <label>
          Publication status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="draft">Save as private draft</option>
            <option value="published">Publish on website</option>
            <option value="closed">
              Closed / no longer accepting applications
            </option>
          </select>
        </label>
      </section>
      <Feedback {...feedback} />
      <div className="vac-actions">
        <button
          type="button"
          className="btn outline"
          disabled={step === 0 || busy}
          onClick={() => go(step - 1)}
        >
          <ArrowLeft size={17} /> Back
        </button>
        {step < 3 ? (
          <button
            key="continue"
            type="button"
            className="btn navy"
            onClick={(e) => {
              e.preventDefault();
              next();
            }}
          >
            Continue <ArrowRight size={17} />
          </button>
        ) : (
          <button
            key="save"
            type="submit"
            className="btn orange"
            disabled={busy}
          >
            {busy
              ? "Saving…"
              : status === "published"
                ? "Publish vacancy"
                : id
                  ? "Save changes"
                  : "Save vacancy"}{" "}
            <Check size={17} />
          </button>
        )}
      </div>
    </form>
  );
}
