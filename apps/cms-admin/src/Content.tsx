import {
  createContext,
  useContext,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { PageBuilder } from "@cityline/page-builder";
import {
  createSection,
  type Page as BuilderPage,
  type RendererExtension,
} from "@cityline/page-renderer";
import "@cityline/page-builder/style.css";
import "@cityline/page-renderer/style.css";
import "./content.css";
import { request, ApiError, type Resource } from "./api";
import { useResource } from "./App";
import { useUnsaved } from "./guard";
import { Heading, Loading, Notice, Confirm } from "./components";
import { aznToMinor, minorToAzn } from "./money";
interface Field {
  key: string;
  label: string;
  kind: string;
  required?: boolean;
  referenceTypeKey?: string;
}
interface Definition {
  typeKey: string;
  label: string;
  builder: boolean;
  defaultPayload?: Record<string, unknown>;
  fields?: Field[];
}
interface Draft {
  typeKey: string;
  slug: string;
  title: { az: string; ru?: string | null; en?: string | null };
  payload: Record<string, unknown>;
  localeApprovals: { az: boolean; ru: boolean; en: boolean };
}
interface Entry extends Draft {
  id: string;
  version: number;
  publishedRevisionId: string | null;
}
const bodyOf = (entry: Draft): Draft => ({
  typeKey: entry.typeKey,
  slug: entry.slug,
  title: entry.title,
  payload: entry.payload,
  localeApprovals: entry.localeApprovals,
});
export const CmsBuilderExtensions = createContext<readonly RendererExtension[]>(
  [],
);
export function ContentIndex() {
  const types = useResource<{ items: Definition[] }>("/entry-types");
  const [search, setSearch] = useSearchParams();
  const type = search.get("typeKey") ?? "";
  const offset = Number(search.get("offset") ?? 0);
  const rows = useResource<{ items: Entry[]; nextOffset: number | null }>(
    "/entries?offset=" +
      offset +
      (type ? "&typeKey=" + encodeURIComponent(type) : ""),
  );
  return (
    <>
      <Heading eyebrow="Saytın məzmunu" title="Kontent">
        <Link
          className="button primary"
          to={
            "/content/new" +
            (type ? "?typeKey=" + encodeURIComponent(type) : "")
          }
        >
          + Yeni kontent
        </Link>
      </Heading>
      <Notice error={types.error ?? rows.error} />
      <div className="content-tabs">
        {types.value?.data.items.map((d) => (
          <button
            key={d.typeKey}
            className={type === d.typeKey ? "primary" : ""}
            onClick={() => setSearch({ typeKey: d.typeKey })}
          >
            {d.label}
          </button>
        ))}
      </div>
      {!rows.value ? (
        <Loading />
      ) : (
        <section className="panel table-panel">
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Başlıq</th>
                  <th>Növ</th>
                  <th>Vəziyyət</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.value.data.items.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <Link to={"/content/" + e.id}>{e.title.az}</Link>
                    </td>
                    <td>
                      {types.value?.data.items.find(
                        (d) => d.typeKey === e.typeKey,
                      )?.label ?? e.typeKey}
                    </td>
                    <td>
                      {e.publishedRevisionId
                        ? "Yayımlanmış versiya var"
                        : "Qaralama"}
                    </td>
                    <td>
                      <Link to={"/content/" + e.id}>Redaktə et ↗</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!rows.value.data.items.length ? (
            <p className="intro">Kontent yoxdur.</p>
          ) : null}
          <div className="pagination">
            <button
              disabled={!offset}
              onClick={() =>
                setSearch({
                  typeKey: type,
                  offset: String(Math.max(0, offset - 50)),
                })
              }
            >
              Əvvəlki
            </button>
            <button
              disabled={rows.value.data.nextOffset === null}
              onClick={() =>
                setSearch({
                  typeKey: type,
                  offset: String(rows.value!.data.nextOffset),
                })
              }
            >
              Növbəti
            </button>
          </div>
        </section>
      )}
    </>
  );
}
export function ContentEditor() {
  const { id } = useParams();
  const types = useResource<{ items: Definition[] }>("/entry-types");
  const [query] = useSearchParams();
  const loaded = useResource<Entry>(
    id && id !== "new" ? "/entries/" + id : "/entry-types",
  );
  const isNew = !id || id === "new";
  if (types.error || (!isNew && loaded.error))
    return <Notice error={types.error ?? loaded.error} />;
  if (!types.value || (!isNew && !loaded.value)) return <Loading />;
  const type = types.value.data.items.find(
    (d) =>
      d.typeKey ===
      (query.get("typeKey") ?? types.value!.data.items[0]?.typeKey),
  );
  const initial = isNew ? undefined : (loaded.value as Resource<Entry>);
  return (
    <EntryForm
      key={id ?? "new"}
      definitions={types.value.data.items}
      initial={initial}
      initialType={type}
    />
  );
}
function EntryForm({
  definitions,
  initial,
  initialType,
}: {
  definitions: Definition[];
  initial?: Resource<Entry>;
  initialType?: Definition;
}) {
  const extensions = useContext(CmsBuilderExtensions);
  const navigate = useNavigate();
  const empty = (): Draft => ({
    typeKey: initialType?.typeKey ?? "",
    slug: "yeni-sehife",
    title: { az: "Yeni kontent" },
    payload: initialType?.builder
      ? {
          builderPage: {
            builderSchemaVersion: 1,
            pageId: crypto.randomUUID(),
            sections: [createSection("hero")],
          },
        }
      : (initialType?.defaultPayload ?? {}),
    localeApprovals: { az: true, ru: false, en: false },
  });
  const [base, setBase] = useState(initial);
  const [draft, setDraft] = useState<Draft>(() =>
    initial ? bodyOf(initial.data) : empty(),
  );
  const [error, setError] = useState<unknown>(),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [latest, setLatest] = useState<Resource<Entry>>(),
    [confirm, setConfirm] = useState<"publish" | "unpublish">();
  const definition = definitions.find((d) => d.typeKey === draft.typeKey);
  const dirty =
    !base || JSON.stringify(draft) !== JSON.stringify(bodyOf(base.data));
  const clear = useUnsaved(dirty);
  const [relations, setRelations] = useState<Record<string, Entry[]>>({});
  useEffect(() => {
    const controller = new AbortController();
    for (const field of definition?.fields ?? [])
      if (field.referenceTypeKey)
        void request<{ items: Entry[] }>(
          "/entries?typeKey=" + encodeURIComponent(field.referenceTypeKey),
          { signal: controller.signal },
        )
          .then((v) => {
            if (!controller.signal.aborted)
              setRelations((prev) => ({ ...prev, [field.key]: v.data.items }));
          })
          .catch(() => {});
    return () => controller.abort();
  }, [definition]);
  function payload(key: string, value: unknown) {
    setDraft((d) => ({ ...d, payload: { ...d.payload, [key]: value } }));
  }
  async function save(e?: FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError(undefined);
    setNotice("");
    try {
      const result = await request<Entry>(
        base ? "/entries/" + base.data.id : "/entries",
        { method: base ? "PATCH" : "POST", body: draft, etag: base?.etag },
      );
      setBase(result);
      setDraft(bodyOf(result.data));
      clear();
      setNotice("Qaralama saxlanıldı. Saytdakı yayımlanmış versiya dəyişmədi.");
      if (!base) navigate("/content/" + result.data.id, { replace: true });
    } catch (err) {
      setError(err);
      if (err instanceof ApiError && err.status === 412 && base)
        try {
          setLatest(await request<Entry>("/entries/" + base.data.id));
        } catch (load) {
          setError(load);
        }
    } finally {
      setBusy(false);
    }
  }
  async function publication() {
    if (!base || !confirm) return;
    setBusy(true);
    setError(undefined);
    try {
      const result = await request<Entry>(
        "/entries/" + base.data.id + "/" + confirm,
        { method: "POST", body: {}, etag: base.etag },
      );
      setBase(result);
      setDraft(bodyOf(result.data));
      clear();
      window.dispatchEvent(new Event("cityline:published"));
      setNotice(
        confirm === "publish"
          ? "Saxlanmış versiya yayımlandı."
          : "Səhifə yayımdan çıxarıldı.",
      );
      setConfirm(undefined);
    } catch (err) {
      setError(err);
      setConfirm(undefined);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="entry-editor">
      <Heading
        eyebrow={definition?.label ?? "Kontent"}
        title={base ? draft.title.az : "Yeni kontent"}
      >
        <Link
          className="button"
          to={"/content?typeKey=" + encodeURIComponent(draft.typeKey)}
        >
          Siyahıya qayıt
        </Link>
      </Heading>
      <Notice error={error} />
      {notice ? (
        <p className="notice" role="status">
          {notice}
        </p>
      ) : null}
      {latest ? (
        <div className="notice">
          <p>
            Serverdə başqa dəyişiklik var. Sizin qaralamanız saxlanılıb; son
            versiyanı götürmək onu əvəz edəcək.
          </p>
          <button
            onClick={() => {
              setBase(latest);
              setDraft(bodyOf(latest.data));
              setLatest(undefined);
              setError(undefined);
              clear();
            }}
          >
            Server versiyasını götür
          </button>
        </div>
      ) : null}
      <form className="panel" onSubmit={save}>
        <div className="entry-meta">
          <label>
            Kontent növü
            <select
              disabled={Boolean(base)}
              value={draft.typeKey}
              onChange={(e) => {
                const d = definitions.find((t) => t.typeKey === e.target.value);
                setDraft((v) => ({
                  ...v,
                  typeKey: e.target.value,
                  payload: d?.builder
                    ? {
                        builderPage: {
                          builderSchemaVersion: 1,
                          pageId: crypto.randomUUID(),
                          sections: [createSection("hero")],
                        },
                      }
                    : (d?.defaultPayload ?? {}),
                }));
              }}
            >
              {definitions.map((d) => (
                <option key={d.typeKey} value={d.typeKey}>
                  {d.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Ünvan yolu
            <input
              value={draft.slug}
              maxLength={180}
              onChange={(e) =>
                setDraft((d) => ({ ...d, slug: e.target.value }))
              }
            />
          </label>
        </div>
        <div className="entry-meta">
          {(["az", "ru", "en"] as const).map((locale) => (
            <label key={locale}>
              {locale.toUpperCase()} başlıq
              <input
                required={locale === "az"}
                value={draft.title[locale] ?? ""}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    title: { ...d.title, [locale]: e.target.value || null },
                  }))
                }
              />
            </label>
          ))}
        </div>
        {definition?.fields?.map((field) => (
          <label key={field.key}>
            {field.label}
            {field.referenceTypeKey ? (
              <select
                multiple
                value={
                  Array.isArray(draft.payload[field.key])
                    ? (draft.payload[field.key] as string[])
                    : []
                }
                onChange={(e) =>
                  payload(
                    field.key,
                    Array.from(e.target.selectedOptions, (o) => o.value),
                  )
                }
              >
                {relations[field.key]?.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title.az}
                  </option>
                ))}
              </select>
            ) : field.kind === "boolean" ? (
              <input
                type="checkbox"
                checked={Boolean(draft.payload[field.key])}
                onChange={(e) => payload(field.key, e.target.checked)}
              />
            ) : field.kind === "money" ? (
              <MoneyField
                key={String(base?.data.version ?? "new") + field.key}
                value={draft.payload[field.key]}
                required={field.required}
                onChange={(value) => payload(field.key, value)}
              />
            ) : field.kind === "textarea" ? (
              <textarea
                value={String(draft.payload[field.key] ?? "")}
                onChange={(e) => payload(field.key, e.target.value)}
              />
            ) : field.kind === "json" ? (
              <JsonField
                value={draft.payload[field.key]}
                onChange={(v) => payload(field.key, v)}
              />
            ) : (
              <input
                type={
                  field.kind === "number"
                    ? "number"
                    : field.kind === "date"
                      ? "date"
                      : "text"
                }
                required={field.required}
                value={String(draft.payload[field.key] ?? "")}
                onChange={(e) =>
                  payload(
                    field.key,
                    field.kind === "number"
                      ? e.target.value === ""
                        ? null
                        : Number(e.target.value)
                      : e.target.value,
                  )
                }
              />
            )}
          </label>
        ))}
        <fieldset>
          <legend>Tərcümə təsdiqi</legend>
          <p className="field-help">
            Mətn dəyişdikdə RU/EN təsdiqi serverdə yenidən yoxlanmaq üçün
            sıfırlanır. Tərcüməni ayrıca saxladıqdan sonra təsdiqləyin.
          </p>
          {(["az", "ru", "en"] as const).map((l) => (
            <label className="checkbox" key={l}>
              <input
                type="checkbox"
                checked={draft.localeApprovals[l]}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    localeApprovals: {
                      ...d.localeApprovals,
                      [l]: e.target.checked,
                    },
                  }))
                }
              />
              {l.toUpperCase()} təsdiqlənib
            </label>
          ))}
        </fieldset>
        <div className="actions">
          <button
            className="primary"
            disabled={busy || !dirty || Boolean(latest)}
          >
            Qaralamanı saxla
          </button>
          <button
            type="button"
            disabled={busy || dirty || !base}
            onClick={() => setConfirm("publish")}
          >
            Yayımla
          </button>
          <button
            type="button"
            disabled={busy || dirty || !base?.data.publishedRevisionId}
            onClick={() => setConfirm("unpublish")}
          >
            Yayımdan çıxar
          </button>
        </div>
      </form>
      {definition?.builder && draft.payload.builderPage ? (
        <section className="entry-builder">
          <PageBuilder
            persistence="cms"
            toolbarActions={
              <>
                <button disabled={busy || !dirty} onClick={() => void save()}>
                  CMS-də saxla
                </button>
                <button
                  disabled={busy || dirty || !base}
                  onClick={() => setConfirm("publish")}
                >
                  CMS-də yayımla
                </button>
              </>
            }
            extensions={extensions}
            value={draft.payload.builderPage as BuilderPage}
            savedValue={
              base?.data.payload.builderPage as BuilderPage | undefined
            }
            onChange={(page) => payload("builderPage", page)}
          />
        </section>
      ) : null}
      {confirm ? (
        <Confirm
          title={
            confirm === "publish"
              ? "Saxlanmış versiya yayımlansın?"
              : "Yayımdan çıxarılsın?"
          }
          onCancel={() => setConfirm(undefined)}
          onConfirm={() => void publication()}
          busy={busy}
        >
          {confirm === "publish"
            ? "Yalnız saxlanmış qaralama saytda görünəcək."
            : "Sayt bu kontentin yayımlanmış versiyasını göstərməyəcək."}
        </Confirm>
      ) : null}
    </div>
  );
}
function MoneyField({
  value,
  required,
  onChange,
}: {
  value: unknown;
  required?: boolean;
  onChange: (value: string) => void;
}) {
  const [text, setText] = useState(() => minorToAzn(value));
  return (
    <input
      type="text"
      inputMode="decimal"
      required={required}
      value={text}
      placeholder="25,00"
      onChange={(e) => {
        setText(e.target.value);
        const minor = aznToMinor(e.target.value);
        e.target.setCustomValidity(
          minor === undefined
            ? "AZN qiymətini ən çox iki onluq rəqəmlə daxil edin"
            : "",
        );
        onChange(minor ?? "");
      }}
    />
  );
}
function JsonField({
  value,
  onChange,
}: {
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  const [text, setText] = useState(JSON.stringify(value ?? [], null, 2));
  return (
    <textarea
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        try {
          onChange(JSON.parse(e.target.value));
          e.target.setCustomValidity("");
        } catch {
          e.target.setCustomValidity("Düzgün JSON daxil edin");
        }
      }}
    />
  );
}
