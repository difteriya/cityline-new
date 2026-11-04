import { useUnsaved, GuardProvider } from "./guard";
import { useEffect, useState, type FormEvent } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Badge, Button, Confirm, Field, Notice } from "@ui";
import {
  allPages,
  ApiError,
  errorText,
  request,
  safeUrl,
  type Actor,
  type Customer,
  type Page,
  type Project,
  type Result,
  type User,
} from "./api";
const projectLabels: Record<string, string> = {
  planned: "Planlaşdırılır",
  in_progress: "Hazırlanır",
  review: "Yoxlanılır",
  live: "Yayımdadır",
  archived: "Arxivdə",
};
const coopLabels: Record<string, string> = {
  active: "Aktiv əməkdaşlıq",
  support: "Support",
  ended: "Əməkdaşlıq bitib",
};
import { formatDate as date } from "./format";
function useData<T>(path: string, revision = 0) {
  const [result, setResult] = useState<{
    path: string;
    value?: Result<T>;
    error?: unknown;
  }>({ path });
  useEffect(() => {
    const c = new AbortController();
    setResult({ path });
    if (path.endsWith("/new")) return () => c.abort();
    request<T>(path, { signal: c.signal })
      .then((value) => setResult({ path, value }))
      .catch((error) => {
        if (!c.signal.aborted) setResult({ path, error });
      });
    return () => c.abort();
  }, [path, revision]);
  return result.path === path ? result : { path };
}
function Failure({ error }: { error: unknown }) {
  return (
    <Notice error>
      {errorText(error)}
      {error instanceof ApiError && error.requestId ? (
        <small className="request-id">Sorğu: {error.requestId}</small>
      ) : null}
    </Notice>
  );
}
function Loading() {
  return (
    <div className="loading" role="status">
      Məlumatlar yüklənir…
    </div>
  );
}
function Title({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-title">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 tabIndex={-1}>{title}</h1>
      </div>
      {children}
    </div>
  );
}
function External({
  url,
  children,
}: {
  url: string;
  children: React.ReactNode;
}) {
  const safe = safeUrl(url);
  return safe ? (
    <a
      className="button secondary"
      href={safe}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children} <span aria-hidden="true">↗</span>
    </a>
  ) : (
    <span>Keçid əlçatan deyil</span>
  );
}
export function App() {
  const [actor, setActor] = useState<Actor | null>();
  const [error, setError] = useState<unknown>();
  const [epoch, setEpoch] = useState(0);
  const nav = useNavigate();
  const location = useLocation();
  useEffect(() => {
    const c = new AbortController();
    request<Actor>("/me", { signal: c.signal })
      .then((r) => setActor(r.data))
      .catch((e) => {
        if (!c.signal.aborted) {
          if (e instanceof ApiError && e.status === 401) setActor(null);
          else setError(e);
        }
      });
    const expired = () => {
      setActor(null);
      setEpoch((v) => v + 1);
      nav("/login", { replace: true });
    };
    window.addEventListener("session-expired", expired);
    return () => {
      c.abort();
      window.removeEventListener("session-expired", expired);
    };
  }, [nav]);
  useEffect(() => {
    document.querySelector<HTMLElement>("main h1")?.focus();
  }, [location.pathname]);
  if (error)
    return (
      <main className="login-wrap">
        <Failure error={error} />
        <Button onClick={() => window.location.reload()}>
          Yenidən cəhd et
        </Button>
      </main>
    );
  if (actor === undefined) return <Loading />;
  if (!actor)
    return (
      <Login
        onLogin={(a) => {
          setActor(a);
          setEpoch((v) => v + 1);
          nav("/projects", { replace: true });
        }}
      />
    );
  return (
    <GuardProvider key={`${actor.id}:${epoch}`}>
      <Workspace
        key={`${actor.id}:${epoch}`}
        actor={actor}
        onLogout={() => {
          setActor(null);
          setEpoch((v) => v + 1);
          nav("/login", { replace: true });
        }}
      />
    </GuardProvider>
  );
}
function Login({ onLogin }: { onLogin: (actor: Actor) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const [password, setPassword] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    setError(undefined);
    try {
      await request("/auth/sign-in/email", {
        method: "POST",
        body: { email: fd.get("email"), password, rememberMe: false },
      });
      setPassword("");
      onLogin((await request<Actor>("/me")).data);
    } catch (e) {
      setError(e);
      setPassword("");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-wrap">
      <section className="login-card">
        <div className="brand">
          <span className="brand-mark">i</span> idarə
          <span className="brand-dot">.</span>
        </div>
        <p className="eyebrow">VAHİD İDARƏETMƏ PLATFORMASI</p>
        <h1>İşləriniz bir yerdə.</h1>
        <p className="muted">
          Hesabınıza daxil olun və layihələrinizə davam edin.
        </p>
        <form onSubmit={submit}>
          <Field label="E-poçt">
            <input
              name="email"
              type="email"
              autoComplete="username"
              required
              maxLength={254}
            />
          </Field>
          <Field label="Şifrə">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              maxLength={128}
            />
          </Field>
          {error ? <Failure error={error} /> : null}
          <Button disabled={busy} type="submit">
            {busy ? "Daxil olunur…" : "Daxil ol"}{" "}
            <span aria-hidden="true">→</span>
          </Button>
        </form>
        <p className="login-foot">
          Giriş hesabı platforma administratoru tərəfindən yaradılır.
        </p>
      </section>
      <div className="login-caption">
        Müştərilər. Layihələr. Davamlı əməkdaşlıq.
      </div>
    </main>
  );
}
function Workspace({
  actor,
  onLogout,
}: {
  actor: Actor;
  onLogout: () => void;
}) {
  const owner = actor.role === "superadmin";
  const path = useLocation().pathname;
  const nav = useNavigate();
  const [mobile, setMobile] = useState(false);
  const [logoutError, setLogoutError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  const projectPath = owner ? "/projects" : "/customer/projects";
  const [catalog, setCatalog] = useState<Project[]>([]);
  const [catalogError, setCatalogError] = useState<unknown>();
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    allPages<Project>(projectPath, c.signal)
      .then(setCatalog)
      .catch((e) => {
        if (!c.signal.aborted) setCatalogError(e);
      });
    return () => c.abort();
  }, [projectPath, refresh]);
  useEffect(() => setMobile(false), [path]);
  async function logout() {
    setBusy(true);
    try {
      await request("/auth/sign-out", { method: "POST", body: {} });
      onLogout();
    } catch (e) {
      setLogoutError(e);
    } finally {
      setBusy(false);
    }
  }
  const parts = path.split("/").filter(Boolean);
  let content;
  if (parts[0] === "customers" && owner) {
    content = parts[1] ? (
      <CustomerDetail
        key={parts[1]}
        id={parts[1]}
        onChanged={() => setRefresh((x) => x + 1)}
      />
    ) : (
      <List key="customers" kind="customers" owner />
    );
  } else if (parts[0] === "users" && owner && parts[1])
    content = <UserDetail key={parts[1]} id={parts[1]} />;
  else if (parts[0] === "projects" && parts[1])
    content = (
      <ProjectDetail
        key={parts[1]}
        id={parts[1]}
        owner={owner}
        onChanged={() => setRefresh((x) => x + 1)}
      />
    );
  else if (path === "/" || path === "/projects" || path === "/login")
    content = <List key="projects" kind="projects" owner={owner} />;
  else
    content = (
      <>
        <Title eyebrow="PLATFORMA" title="Səhifə tapılmadı" />
        <Link to="/projects">Layihələrə qayıt</Link>
      </>
    );
  return (
    <div className="app-shell">
      <a className="skip" href="#main">
        Məzmuna keç
      </a>
      <aside className={`sidebar ${mobile ? "open" : ""}`}>
        <Link to="/projects" className="brand">
          <span className="brand-mark">i</span> idarə
          <span className="brand-dot">.</span>
        </Link>
        <div className="workspace-label">
          {owner ? "İŞ MƏKANI" : "MÜŞTƏRİ KABİNETİ"}
        </div>
        <nav aria-label="Əsas menyu">
          <NavLink to="/projects">
            <span aria-hidden="true">▦</span> Layihələr
          </NavLink>
          {owner ? (
            <NavLink to="/customers">
              <span aria-hidden="true">◎</span> Müştərilər
            </NavLink>
          ) : null}
        </nav>
        <div className="sidebar-bottom">
          <span className="avatar">{owner ? "S" : "M"}</span>
          <div>
            <strong>{owner ? "Superadmin" : "Müştəri hesabı"}</strong>
            <small>
              {owner ? "Platforma idarəetməsi" : "Layihələrə giriş"}
            </small>
          </div>
          <button
            className="logout"
            aria-label="Hesabdan çıx"
            disabled={busy}
            onClick={logout}
          >
            ↪
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <button
            className="menu-toggle"
            aria-label="Menyunu aç və ya bağla"
            aria-expanded={mobile}
            onClick={() => setMobile((v) => !v)}
          >
            ☰
          </button>
          <span className="breadcrumb">
            İş məkanı <span>/</span>{" "}
            {parts[0] === "customers" ? "Müştərilər" : "Layihələr"}
          </span>
          <label className="project-switch">
            <span>Layihəyə keç</span>
            <select
              aria-label="Layihə seç"
              value={
                parts[0] === "projects" &&
                parts[1] &&
                catalog.some((p) => p.id === parts[1])
                  ? parts[1]
                  : ""
              }
              onChange={(e) => {
                if (e.target.value) nav(`/projects/${e.target.value}`);
              }}
            >
              <option value="">Layihə seçin</option>
              {catalog.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        </header>
        <main id="main">
          {logoutError ? <Failure error={logoutError} /> : null}
          {catalogError ? (
            <Notice>
              Layihə seçimi yüklənmədi. Siyahıdan istifadə edin.{" "}
              <button
                onClick={() => {
                  setCatalogError(undefined);
                  setRefresh((x) => x + 1);
                }}
              >
                Yenidən cəhd et
              </button>
            </Notice>
          ) : null}
          {content}
        </main>
        <footer>
          İdarə platforması <span>Müstəqil layihələr. Vahid iş məkanı.</span>
        </footer>
      </div>
    </div>
  );
}
function List({
  kind,
  owner,
}: {
  kind: "projects" | "customers";
  owner: boolean;
}) {
  const [cursor, setCursor] = useState<string>();
  const [history, setHistory] = useState<(string | undefined)[]>([]);
  const endpoint =
    kind === "customers"
      ? "/customers"
      : owner
        ? "/projects"
        : "/customer/projects";
  const query = new URLSearchParams({ limit: "25" });
  if (cursor) query.set("cursor", cursor);
  const { value, error } = useData<Page<Customer | Project>>(
    `${endpoint}?${query}`,
  );
  return (
    <>
      <Title
        eyebrow={kind === "customers" ? "ƏMƏKDAŞLIQLAR" : "LAYİHƏ PORTFELİ"}
        title={kind === "customers" ? "Müştərilər" : "Layihələr"}
      >
        {owner ? (
          <Link className="button primary" to={`/${kind}/new`}>
            ＋ {kind === "customers" ? "Yeni müştəri" : "Yeni layihə"}
          </Link>
        ) : null}
      </Title>
      <p className="page-intro">
        {kind === "customers"
          ? "Müştərilərinizin məlumatlarını və əməkdaşlıq vəziyyətini idarə edin."
          : owner
            ? "Layihələri təşkil edin və idarəetmə panellərinə keçin."
            : "Layihənizi seçin və onun idarəetmə panelinə keçin."}
      </p>
      {error ? (
        <Failure error={error} />
      ) : !value ? (
        <Loading />
      ) : (
        <section className="panel">
          <div className="panel-heading">
            <h2>
              {kind === "customers" ? "Müştəri siyahısı" : "Bütün layihələr"}
            </h2>
            <span className="muted">
              Bu səhifədə {value.data.items.length} nəticə
            </span>
          </div>
          {value.data.items.length === 0 ? (
            <div className="empty">
              <span aria-hidden="true">▦</span>
              <h3>
                {kind === "customers"
                  ? "Hələ müştəri yoxdur"
                  : "Hələ layihə yoxdur"}
              </h3>
              <p>
                {owner
                  ? "Başlamaq üçün ilk qeydi yaradın."
                  : "Layihə təyin edildikdə burada görünəcək."}
              </p>
            </div>
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>{kind === "customers" ? "Müştəri" : "Layihə"}</th>
                    <th>{kind === "customers" ? "Əlaqə" : "Vebsayt"}</th>
                    <th>{owner ? "Vəziyyət" : "CMS bağlantısı"}</th>
                    <th>
                      <span className="sr-only">Əməliyyat</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {value.data.items.map((item) => {
                    const c = item as Customer,
                      p = item as Project;
                    return (
                      <tr key={item.id}>
                        <td>
                          <Link
                            className="entity-link"
                            to={`/${kind}/${item.id}`}
                          >
                            <span className="entity-avatar">
                              {(c.displayName ?? p.name)
                                .slice(0, 1)
                                .toUpperCase()}
                            </span>
                            {c.displayName ?? p.name}
                          </Link>
                        </td>
                        <td>
                          <span className="muted">
                            {kind === "customers"
                              ? (c.contacts.email ?? c.contacts.phone ?? "—")
                              : safeUrl(p.publicUrl)
                                ? new URL(p.publicUrl).hostname
                                : "—"}
                          </span>
                        </td>
                        <td>
                          <Badge
                            tone={
                              c.active === false
                                ? "neutral"
                                : p.projectStatus === "live"
                                  ? "success"
                                  : "neutral"
                            }
                          >
                            {kind === "customers"
                              ? c.active
                                ? coopLabels[c.cooperationStatus]
                                : "Deaktiv"
                              : owner
                                ? projectLabels[p.projectStatus ?? "planned"]
                                : "Birbaşa giriş"}
                          </Badge>
                        </td>
                        <td>
                          <Link
                            className="text-link"
                            to={`/${kind}/${item.id}`}
                          >
                            Bax <span aria-hidden="true">→</span>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className="pagination">
            <span>Səhifə {history.length + 1}</span>
            <div>
              <Button
                variant="secondary"
                disabled={!history.length}
                onClick={() => {
                  setCursor(history.at(-1));
                  setHistory((h) => h.slice(0, -1));
                }}
              >
                Əvvəlki
              </Button>
              <Button
                variant="secondary"
                disabled={!value.data.page.hasMore}
                onClick={() => {
                  setHistory((h) => [...h, cursor]);
                  setCursor(value.data.page.nextCursor ?? undefined);
                }}
              >
                Növbəti
              </Button>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
function CustomerDetail({
  id,
  onChanged,
}: {
  id: string;
  onChanged: () => void;
}) {
  const [saved, setSaved] = useState<Customer>();
  const isNew = id === "new";
  const state = useData<Customer>(`/customers/${id}`);
  const nav = useNavigate();
  if (!isNew && !state.value)
    return state.error ? <Failure error={state.error} /> : <Loading />;
  return (
    <>
      <Title
        eyebrow="MÜŞTƏRİ İDARƏETMƏSİ"
        title={
          isNew
            ? "Yeni müştəri"
            : (saved?.displayName ?? state.value!.data.displayName)
        }
      />
      <Link className="back-link" to="/customers">
        ← Müştərilərə qayıt
      </Link>
      <CustomerForm
        initial={isNew ? undefined : state.value}
        onSaved={(c) => {
          setSaved(c);
          onChanged();
          if (isNew) nav(`/customers/${c.id}`, { replace: true });
        }}
      />
      {!isNew ? <Provision customerId={id} /> : null}
    </>
  );
}
function CustomerForm({
  initial,
  onSaved,
}: {
  initial?: Result<Customer>;
  onSaved: (c: Customer) => void;
}) {
  const [version, setVersion] = useState(initial?.etag);
  const [form, setForm] = useState({
    displayName: initial?.data.displayName ?? "",
    email: initial?.data.contacts.email ?? "",
    phone: initial?.data.contacts.phone ?? "",
    cooperationStatus: initial?.data.cooperationStatus ?? "active",
    active: initial?.data.active ?? true,
  });
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [success, setSuccess] = useState(false);
  const update = (name: string, value: unknown) => {
    setForm((v) => ({ ...v, [name]: value }));
    setDirty(true);
    setSuccess(false);
  };
  const markSaved = useUnsaved(dirty);
  async function save() {
    setBusy(true);
    setError(undefined);
    try {
      const body = {
        displayName: form.displayName,
        contacts: {
          ...(form.email ? { email: form.email } : {}),
          ...(form.phone ? { phone: form.phone } : {}),
        },
        cooperationStatus: form.cooperationStatus,
        ...(initial ? { active: form.active } : {}),
      };
      const r = await request<Customer>(
        initial ? `/customers/${initial.data.id}` : "/customers",
        {
          method: initial ? "PATCH" : "POST",
          body,
          etag: version ?? undefined,
        },
      );
      setVersion(r.etag);
      markSaved();
      setDirty(false);
      setSuccess(true);
      setConfirm(false);
      onSaved(r.data);
    } catch (e) {
      setError(e);
      setConfirm(false);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel form-panel">
      <h2>Müştəri məlumatları</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (initial && initial.data.active && !form.active) setConfirm(true);
          else void save();
        }}
      >
        <div className="form-grid">
          <Field label="Ad / şirkət adı">
            <input
              required
              maxLength={160}
              value={form.displayName}
              onChange={(e) => update("displayName", e.target.value)}
            />
          </Field>
          <Field label="Əməkdaşlıq vəziyyəti">
            <select
              value={form.cooperationStatus}
              onChange={(e) => update("cooperationStatus", e.target.value)}
            >
              {Object.entries(coopLabels).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <Field label="E-poçt">
            <input
              type="email"
              maxLength={254}
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
            />
          </Field>
          <Field label="Telefon">
            <input
              type="tel"
              maxLength={40}
              value={form.phone}
              onChange={(e) => update("phone", e.target.value)}
            />
          </Field>
        </div>
        {initial ? (
          <label className="check">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => update("active", e.target.checked)}
            />
            Müştərinin platforma girişi aktivdir
          </label>
        ) : null}
        {error ? <Failure error={error} /> : null}
        {success ? <Notice>Dəyişikliklər saxlanıldı.</Notice> : null}
        <div className="form-bottom">
          <span className="muted">
            {initial
              ? `Yaradılıb: ${date(initial.data.createdAt)}`
              : "Əlaqə məlumatları istəyə bağlıdır."}
          </span>
          <Button type="submit" disabled={busy || (!dirty && !!initial)}>
            {busy ? "Saxlanılır…" : "Saxla"}
          </Button>
        </div>
      </form>
      {confirm ? (
        <Confirm
          title="Müştərini deaktiv edək?"
          busy={busy}
          onCancel={() => setConfirm(false)}
          onConfirm={() => void save()}
        >
          Platforma sessiyaları bağlanacaq. Müstəqil CMS və saytın fəaliyyəti
          davam edəcək.
        </Confirm>
      ) : null}
    </section>
  );
}
function ProjectDetail({
  id,
  owner,
  onChanged,
}: {
  id: string;
  owner: boolean;
  onChanged: () => void;
}) {
  const [saved, setSaved] = useState<Project>();
  const isNew = id === "new" && owner;
  const state = useData<Project>(`${owner ? "" : "/customer"}/projects/${id}`);
  const nav = useNavigate();
  if (!isNew && !state.value)
    return state.error ? <Failure error={state.error} /> : <Loading />;
  const p = saved ?? state.value?.data;
  return (
    <>
      <Title eyebrow="LAYİHƏ İŞ MƏKANI" title={isNew ? "Yeni layihə" : p!.name}>
        {p && owner ? (
          <Badge>{projectLabels[p.projectStatus ?? "planned"]}</Badge>
        ) : null}
      </Title>
      <Link className="back-link" to="/projects">
        ← Layihələrə qayıt
      </Link>
      {p ? (
        <section className="panel access-panel">
          <div>
            <div className="section-icon" aria-hidden="true">
              ↗
            </div>
            <h2>Layihəyə davam edin</h2>
            <p className="muted">
              Vebsaytı açın və ya ayrıca CMS giriş səhifəsinə keçin.
            </p>
          </div>
          <div className="actions">
            <External url={p.publicUrl}>Vebsaytı aç</External>
            <External url={p.cmsUrl}>CMS giriş səhifəsi</External>
          </div>
          <div className="connection-note">
            <Badge>Qurulmayıb</Badge>
            <span>
              Bir kliklə avtomatik giriş bağlantısı hələ qurulmayıb. CMS-də
              ayrıca daxil olun.
            </span>
            <Button disabled variant="secondary">
              Avtomatik giriş
            </Button>
          </div>
        </section>
      ) : null}
      {owner ? (
        <ProjectForm
          initial={isNew ? undefined : state.value}
          onSaved={(r) => {
            setSaved(r);
            onChanged();
            if (isNew) nav(`/projects/${r.id}`, { replace: true });
          }}
        />
      ) : null}
    </>
  );
}
function ProjectForm({
  initial,
  onSaved,
}: {
  initial?: Result<Project>;
  onSaved: (p: Project) => void;
}) {
  const [customers, setCustomers] = useState<Customer[]>();
  const [loadError, setLoadError] = useState<unknown>();
  useEffect(() => {
    const c = new AbortController();
    allPages<Customer>("/customers", c.signal)
      .then(setCustomers)
      .catch((e) => {
        if (!c.signal.aborted) setLoadError(e);
      });
    return () => c.abort();
  }, []);
  const [form, setForm] = useState({
    customerId: initial?.data.customerId ?? "",
    name: initial?.data.name ?? "",
    publicUrl: initial?.data.publicUrl ?? "",
    cmsUrl: initial?.data.cmsUrl ?? "",
    projectStatus: initial?.data.projectStatus ?? "planned",
  });
  const [etag, setEtag] = useState(initial?.etag);
  const [dirty, setDirty] = useState(false),
    [busy, setBusy] = useState(false),
    [confirm, setConfirm] = useState(false),
    [success, setSuccess] = useState(false);
  const [error, setError] = useState<unknown>();
  const update = (name: string, value: string) => {
    setForm((v) => ({ ...v, [name]: value }));
    setDirty(true);
    setSuccess(false);
  };
  const markSaved = useUnsaved(dirty);
  async function save() {
    setBusy(true);
    setError(undefined);
    try {
      const { customerId, ...fields } = form;
      if (!safeUrl(fields.publicUrl) || !safeUrl(fields.cmsUrl))
        throw new ApiError(422, "URL");
      const r = await request<Project>(
        initial ? `/projects/${initial.data.id}` : "/projects",
        {
          method: initial ? "PATCH" : "POST",
          body: initial ? fields : form,
          etag: etag ?? undefined,
        },
      );
      setEtag(r.etag);
      markSaved();
      setDirty(false);
      setSuccess(true);
      setConfirm(false);
      onSaved(r.data);
    } catch (e) {
      setError(e);
      setConfirm(false);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel form-panel">
      <h2>Layihə məlumatları</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (
            form.projectStatus === "archived" &&
            initial?.data.projectStatus !== "archived"
          )
            setConfirm(true);
          else void save();
        }}
      >
        <div className="form-grid">
          <Field label="Layihə adı">
            <input
              required
              maxLength={160}
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
            />
          </Field>
          <Field
            label="Müştəri"
            hint={
              initial
                ? "Layihənin müştərisi sonradan dəyişdirilmir."
                : undefined
            }
          >
            <select
              required
              disabled={!!initial || !customers}
              value={form.customerId}
              onChange={(e) => update("customerId", e.target.value)}
            >
              <option value="">
                {customers ? "Müştəri seçin" : "Yüklənir…"}
              </option>
              {initial && !customers?.some((c) => c.id === form.customerId) ? (
                <option value={form.customerId}>Təyin edilmiş müştəri</option>
              ) : null}
              {customers?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.displayName}
                  {!c.active ? " (deaktiv)" : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Vebsayt ünvanı">
            <input
              required
              type="url"
              maxLength={2048}
              placeholder="https://example.az"
              value={form.publicUrl}
              onChange={(e) => update("publicUrl", e.target.value)}
            />
          </Field>
          <Field
            label="CMS ünvanı"
            hint="Şifrə, sorğu parametri və # hissəsi olmayan HTTP(S) ünvanı."
          >
            <input
              required
              type="url"
              maxLength={2048}
              placeholder="https://cms.example.az"
              value={form.cmsUrl}
              onChange={(e) => update("cmsUrl", e.target.value)}
            />
          </Field>
          <Field label="Layihənin vəziyyəti">
            <select
              value={form.projectStatus}
              onChange={(e) => update("projectStatus", e.target.value)}
            >
              {Object.entries(projectLabels).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
        </div>
        {loadError ? <Failure error={loadError} /> : null}
        {error ? <Failure error={error} /> : null}
        {success ? <Notice>Layihə saxlanıldı.</Notice> : null}
        <div className="form-bottom">
          <span className="muted">
            {initial
              ? `Yaradılıb: ${date(initial.data.createdAt)}`
              : "CMS bağlantısı ayrıca qurulacaq."}
          </span>
          <Button
            type="submit"
            disabled={busy || (!dirty && !!initial) || (!initial && !customers)}
          >
            {busy ? "Saxlanılır…" : "Saxla"}
          </Button>
        </div>
      </form>
      {confirm ? (
        <Confirm
          title="Layihəni arxivləyək?"
          busy={busy}
          onCancel={() => setConfirm(false)}
          onConfirm={() => void save()}
        >
          Layihə müştəri kataloqunda gizlənəcək. Sayt və müstəqil CMS
          söndürülməyəcək.
        </Confirm>
      ) : null}
    </section>
  );
}
function Provision({ customerId }: { customerId: string }) {
  const [projects, setProjects] = useState<Project[]>();
  const [loadError, setLoadError] = useState<unknown>();
  useEffect(() => {
    const c = new AbortController();
    allPages<Project>("/projects", c.signal)
      .then((p) => setProjects(p.filter((x) => x.customerId === customerId)))
      .catch((e) => {
        if (!c.signal.aborted) setLoadError(e);
      });
    return () => c.abort();
  }, [customerId]);
  const [password, setPassword] = useState(""),
    [ids, setIds] = useState<string[]>([]),
    [dirty, setDirty] = useState(false),
    [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const [user, setUser] = useState<User>();
  const markSaved = useUnsaved(dirty);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = e.currentTarget,
      fd = new FormData(el);
    setBusy(true);
    setError(undefined);
    const body = {
      name: fd.get("name"),
      email: fd.get("email"),
      password,
      projectIds: ids,
    };
    setPassword("");
    try {
      const r = await request<User>(`/customers/${customerId}/users`, {
        method: "POST",
        body,
      });
      setUser(r.data);
      markSaved();
      setDirty(false);
      el.reset();
      setIds([]);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel form-panel">
      <h2>Müştəriyə giriş verin</h2>
      <p className="muted">
        Yeni hesab yaradın və görə biləcəyi layihələri seçin.
      </p>
      <form onSubmit={submit} onChange={() => setDirty(true)}>
        <div className="form-grid">
          <Field label="Ad və soyad">
            <input name="name" required maxLength={160} />
          </Field>
          <Field label="E-poçt">
            <input name="email" type="email" required maxLength={254} />
          </Field>
          <Field
            label="İlkin şifrə"
            hint="12–128 simvol. Yalnız bu hesabın yaradılması üçün istifadə edilir."
          >
            <input
              type="password"
              required
              minLength={12}
              maxLength={128}
              value={password}
              autoComplete="new-password"
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
        </div>
        <fieldset>
          <legend>İcazə verilən layihələr</legend>
          {projects ? (
            projects.length ? (
              projects.map((p) => (
                <label className="check" key={p.id}>
                  <input
                    type="checkbox"
                    checked={ids.includes(p.id)}
                    onChange={(e) =>
                      setIds((v) =>
                        e.target.checked
                          ? [...v, p.id]
                          : v.filter((id) => id !== p.id),
                      )
                    }
                  />
                  {p.name}
                  {p.projectStatus === "archived" ? " (arxivdə)" : ""}
                </label>
              ))
            ) : (
              <p>Bu müştəriyə hələ layihə əlavə edilməyib.</p>
            )
          ) : loadError ? (
            <Failure error={loadError} />
          ) : (
            <Loading />
          )}
        </fieldset>
        {error ? <Failure error={error} /> : null}
        {user ? (
          <Notice>
            Hesab yaradıldı. <Link to={`/users/${user.id}`}>Hesaba bax</Link>
          </Notice>
        ) : null}
        <div className="actions">
          <Button type="submit" disabled={busy || !projects}>
            {busy ? "Yaradılır…" : "Hesab yarat"}
          </Button>
        </div>
      </form>
    </section>
  );
}
function UserDetail({ id }: { id: string }) {
  const { value, error } = useData<User>(`/users/${id}`);
  const [updated, setUpdated] = useState<Result<User>>();
  const [confirm, setConfirm] = useState(false),
    [busy, setBusy] = useState(false);
  const [mutationError, setError] = useState<unknown>();
  const r = updated ?? value;
  if (!r) return error ? <Failure error={error} /> : <Loading />;
  async function toggle() {
    setBusy(true);
    try {
      const result = await request<User>(`/users/${id}`, {
        method: "PATCH",
        etag: r!.etag ?? undefined,
        body: { active: !r!.data.active },
      });
      setUpdated(result);
      setConfirm(false);
    } catch (e) {
      setError(e);
      setConfirm(false);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Title eyebrow="MÜŞTƏRİ HESABI" title={r.data.name} />
      <section className="panel form-panel">
        <p>{r.data.email}</p>
        <Badge>{r.data.active ? "Aktiv" : "Deaktiv"}</Badge>
        <p className="muted">
          Layihə təyinatlarının sonradan redaktəsi bu buraxılışa daxil deyil.
        </p>
        {mutationError ? <Failure error={mutationError} /> : null}
        {r.data.role === "customer" ? (
          <Button
            variant={r.data.active ? "danger" : "primary"}
            onClick={() => setConfirm(true)}
          >
            {r.data.active ? "Hesabı deaktiv et" : "Hesabı aktiv et"}
          </Button>
        ) : null}
      </section>
      {confirm ? (
        <Confirm
          title={r.data.active ? "Hesabı deaktiv edək?" : "Hesabı aktiv edək?"}
          busy={busy}
          onCancel={() => setConfirm(false)}
          onConfirm={() => void toggle()}
        >
          Dəyişiklik platforma hesabına tətbiq edilir. Deaktivləşdirmə mövcud
          sessiyaları bağlayır.
        </Confirm>
      ) : null}
    </>
  );
}

