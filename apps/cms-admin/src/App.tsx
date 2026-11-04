import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  type FormEvent,
} from "react";
import {
  Routes,
  Route,
  Link,
  NavLink,
  Navigate,
  useNavigate,
  useParams,
  useLocation,
} from "react-router-dom";
import {
  request,
  ApiError,
  type Actor,
  type Admin,
  type Installation,
  type Page,
  type Resource,
  type Locale,
  formatDate,
} from "./api";
import { GuardProvider, useUnsaved } from "./guard";
import { Notice, Confirm, Loading, Heading } from "./components";
import { ContentIndex, ContentEditor, CmsBuilderExtensions } from './Content';
import type { RendererExtension } from '@cityline/page-renderer';
const Session = createContext<{ actor: Actor; expire: () => void }>({
  actor: { id: "", role: "admin" },
  expire: () => {},
});
export function useResource<T>(path: string) {
  const [value, setValue] = useState<Resource<T>>(),
    [error, setError] = useState<unknown>(),
    [revision, retry] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    setValue(undefined);
    setError(undefined);
    request<T>(path, { signal: c.signal })
      .then((v) => {
        if (!c.signal.aborted) setValue(v);
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(e);
      });
    return () => c.abort();
  }, [path, revision]);
  return { value, setValue, error, retry: () => retry((v) => v + 1) };
}
export function App({builderExtensions=[]}:{builderExtensions?:readonly RendererExtension[]}={}) {
  const [actor, setActor] = useState<Actor | null>(),
    [error, setError] = useState<unknown>(),
    [retry, setRetry] = useState(0),
    [expired, setExpired] = useState(false);
  const actorRef = useRef(actor);
  actorRef.current = actor;
  const expire = useCallback(() => {
    setActor(null);
    setExpired(false);
  }, []);
  useEffect(() => {
    const onExpired = () => {
      if (actorRef.current) {
        setActor(null);
        setExpired(true);
      }
    };
    window.addEventListener("cms-session-expired", onExpired);
    return () => window.removeEventListener("cms-session-expired", onExpired);
  }, []);
  useEffect(() => {
    const c = new AbortController();
    request<{ user: Actor }>("/me", { signal: c.signal })
      .then((v) => {
        if (!c.signal.aborted) {
          setActor(v.data.user);
          setError(undefined);
        }
      })
      .catch((e) => {
        if (c.signal.aborted) return;
        if (e instanceof ApiError && e.status === 401) setActor(null);
        else setError(e);
      });
    return () => c.abort();
  }, [retry]);
  if (error)
    return (
      <main className="startup">
        <h1>Yerli CMS</h1>
        <Notice error={error} />
        <button
          onClick={() => {
            setError(undefined);
            setRetry((v) => v + 1);
          }}
        >
          Yenidən cəhd et
        </button>
      </main>
    );
  if (actor === undefined)
    return (
      <main className="startup">
        <Loading />
      </main>
    );
  if (!actor)
    return (
      <Login
        expired={expired}
        onLogin={(a) => {
          setExpired(false);
          setActor(a);
        }}
      />
    );
  return (
    <Session.Provider value={{ actor, expire }}>
      <CmsBuilderExtensions.Provider value={builderExtensions}><GuardProvider>
        <Shell />
      </GuardProvider></CmsBuilderExtensions.Provider>
    </Session.Provider>
  );
}
function Login({
  onLogin,
  expired,
}: {
  onLogin: (a: Actor) => void;
  expired: boolean;
}) {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>();
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await request("/auth/sign-in/email", {
        method: "POST",
        body: { email, password },
      });
      setPassword("");
      const me = await request<{ user: Actor }>("/me");
      onLogin(me.data.user);
    } catch (e) {
      setPassword("");
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login">
      <section className="login-story">
        <Link to="/" className="brand">
          idarə<span>.</span>
          <small>YERLİ CMS</small>
        </Link>
        <div>
          <p className="eyebrow">Sizin saytınız. Sizin idarəniz.</p>
          <h1>
            Hər şey öz
            <br />
            yerində.
          </h1>
          <p>
            Bu quraşdırmanın yerli hesabı ilə daxil olun.
            <br />
            Saytın idarəetməsi buradan başlayır.
          </p>
        </div>
        <span className="story-footer">Müstəqil quraşdırma / Yerli giriş</span>
      </section>
      <section className="login-form">
        <div>
          <p className="eyebrow">Xoş gəlmisiniz</p>
          <h2>CMS-ə daxil olun</h2>
          <p className="muted">
            Yalnız bu quraşdırmaya aid administrator hesabı.
          </p>
          {expired ? (
            <p className="notice" role="status">
              Sessiya bitib. Yenidən daxil olun.
            </p>
          ) : null}
          <Notice error={error} />
          <form onSubmit={submit}>
            <label>
              E-poçt
              <input
                name="email"
                type="email"
                autoComplete="username"
                required
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label>
              Şifrə
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                minLength={12}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <button className="primary" disabled={busy}>
              {busy ? "Daxil olunur…" : "Daxil ol →"}
            </button>
          </form>
          <p className="login-help">
            Hesabınız yoxdursa və ya girişinizi itirmisinizsə, bu quraşdırmanın
            operatoru ilə əlaqə saxlayın.
          </p>
        </div>
      </section>
    </main>
  );
}
function Shell() {
  const { expire } = useContext(Session),
    installation = useResource<Installation>("/installation");
  const [open, setOpen] = useState(false),
    [logout, setLogout] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>();
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);
  async function leave() {
    setBusy(true);
    try {
      await request("/auth/sign-out", { method: "POST", body: {} });
      expire();
    } catch (e) {
      setError(e);
      setLogout(false);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="app">
      <a className="skip" href="#main">
        Məzmuna keç
      </a>
      <aside className={open ? "sidebar open" : "sidebar"}>
        <Link to="/" className="brand">
          idarə<span>.</span>
          <small>YERLİ CMS</small>
        </Link>
        <div className="installation-label">
          <span className="status-dot" />
          MÜSTƏQİL QURAŞDIRMA
          <strong>{installation.value?.data.siteName ?? "Yerli CMS"}</strong>
        </div>
        <nav aria-label="Əsas naviqasiya">
          {[
            ["/", "İcmal", "01"],
            ["/admins", "Administratorlar", "02"],
            ["/settings", "Tənzimləmələr", "03"],
            ["/content", "Kontent", "04"],
          ].map(([to, name, n]) => (
            <NavLink key={to} to={to} aria-label={name} end={to === "/"}>
              <span>{n}</span>
              {name}
              <b>↗</b>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <p>Bu saytın yerli idarəetməsi</p>
          <button onClick={() => setLogout(true)}>
            Hesabdan çıx <span>↗</span>
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <button
            className="menu"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            ☰ <span>Menyu</span>
          </button>
          <span>Saytın idarəetmə paneli</span>
          <span className="local-badge">
            <i /> Yerli sessiya
          </span>
        </header>
        <main id="main" tabIndex={-1}>
          <Notice error={error} />
          <Routes>
            <Route
              path="/"
              element={<Overview installation={installation} />}
            />
            <Route path="/admins" element={<Admins />} />
            <Route path="/content" element={<ContentIndex />} />
            <Route path="/content/:id" element={<ContentEditor />} />
            <Route path="/admins/new" element={<AdminCreate />} />
            <Route path="/admins/:id" element={<AdminDetail />} />
            <Route
              path="/settings"
              element={<Settings onSaved={(v) => installation.setValue(v)} />}
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <footer className="workspace-footer">
          <span>idarə. / Müstəqil CMS</span>
          <span>AZ · Asia/Baku</span>
        </footer>
      </div>
      {logout ? (
        <Confirm
          title="Hesabdan çıxılsın?"
          onCancel={() => setLogout(false)}
          onConfirm={leave}
          busy={busy}
        >
          Saxlanılmamış dəyişikliklər itəcək. Bu cihazdakı yerli sessiya
          bağlanacaq.
        </Confirm>
      ) : null}
    </div>
  );
}
function Overview({
  installation,
}: {
  installation: ReturnType<typeof useResource<Installation>>;
}) {
  const v = installation.value?.data;
  return (
    <>
      <Heading
        eyebrow="Yerli idarəetmə"
        title={v?.siteName ?? "Quraşdırma icmalı"}
      />
      <section className="welcome">
        <div>
          <span className="section-no">01 / İCMAL</span>
          <h2>
            İdarəetmə üçün
            <br />
            öz məkanınız.
          </h2>
          <p>
            Yerli hesabları və saytın dil seçimlərini
            <br />
            bu quraşdırmada idarə edin.
          </p>
          <Link className="button primary" to="/settings">
            Tənzimləmələrə bax ↗
          </Link>
        </div>
        <div className="welcome-mark" aria-hidden="true">
          <span>i</span>
          <b>.</b>
        </div>
      </section>
      <div className="overview-grid">
        <section className="panel">
          <h2>Quraşdırma məlumatları</h2>
          <Notice error={installation.error} />
          {installation.error ? (
            <button onClick={installation.retry}>Yenidən cəhd et</button>
          ) : v ? (
            <dl>
              <dt>Quraşdırma ID-si</dt>
              <dd className="mono">{v.id}</dd>
              <dt>Nüvə versiyası</dt>
              <dd>{v.coreVersion}</dd>
              <dt>Yaradılma tarixi</dt>
              <dd>{formatDate(v.createdAt)}</dd>
              <dt>Əsas dil / Panel dili</dt>
              <dd>Azərbaycan dili / Azərbaycan dili</dd>
            </dl>
          ) : (
            <Loading />
          )}
        </section>
        <section className="panel quick">
          <p className="eyebrow">İş sahələri</p>
          <Link to="/admins">
            <strong>Administratorlar</strong>
            <span>Yerli hesablar və giriş vəziyyəti</span>
            <b>↗</b>
          </Link>
          <Link to="/settings">
            <strong>Tənzimləmələr</strong>
            <span>Quraşdırmanın adı və dilləri</span>
            <b>↗</b>
          </Link>
          <p className="muted scope-note">
            <Link to="/content">Sayt kontentini idarə et ↗</Link>
          </p>
        </section>
      </div>
    </>
  );
}
function Admins() {
  const [cursors, setCursors] = useState<string[]>([]);
  const cursor = cursors.at(-1);
  const data = useResource<Page<Admin>>(
    "/admins?limit=25" +
      (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""),
  );
  return (
    <>
      <Heading eyebrow="Giriş və hesablar" title="Administratorlar">
        <Link className="button primary" to="/admins/new">
          + Administrator əlavə et
        </Link>
      </Heading>
      <p className="intro">
        Bu quraşdırmaya giriş icazəsi olan yerli hesablar.
      </p>
      <section className="panel table-panel">
        <Notice error={data.error} />
        {data.error ? (
          <button onClick={data.retry}>Yenidən cəhd et</button>
        ) : !data.value ? (
          <Loading />
        ) : data.value.data.items.length === 0 ? (
          <p>Administrator tapılmadı.</p>
        ) : (
          <div className="table-scroll">
            <table>
              <caption className="sr-only">
                Yerli administrator hesabları
              </caption>
              <thead>
                <tr>
                  <th>Administrator</th>
                  <th>Vəziyyət</th>
                  <th>Yaradılıb</th>
                  <th>
                    <span className="sr-only">Əməliyyat</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.value.data.items.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <Link className="person" to={"/admins/" + a.id}>
                        <span className="avatar">
                          {a.name.slice(0, 1).toLocaleUpperCase("az")}
                        </span>
                        <span>
                          <strong>{a.name}</strong>
                          <small>{a.email}</small>
                        </span>
                      </Link>
                    </td>
                    <td>
                      <span className={"pill " + (a.active ? "active" : "")}>
                        {a.active ? "Aktiv" : "Deaktiv"}
                      </span>
                    </td>
                    <td>{formatDate(a.createdAt)}</td>
                    <td>
                      <Link className="text-link" to={"/admins/" + a.id}>
                        Bax ↗
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="pagination">
          <span>Səhifə {cursors.length + 1} · maksimum 25 hesab</span>
          <div>
            <button
              disabled={!cursors.length || !data.value}
              onClick={() => setCursors((v) => v.slice(0, -1))}
            >
              ← Əvvəlki
            </button>
            <button
              disabled={!data.value?.data.page.hasMore}
              onClick={() => {
                const c = data.value?.data.page.nextCursor;
                if (c) setCursors((v) => [...v, c]);
              }}
            >
              Növbəti →
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
function AdminCreate() {
  const navigate = useNavigate();
  const [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>();
  const clear = useUnsaved(Boolean(name || email || password));
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    const secret = password;
    setPassword("");
    try {
      const v = await request<Admin>("/admins", {
        method: "POST",
        body: { name: name.trim(), email: email.trim(), password: secret },
      });
      clear();
      navigate("/admins/" + v.data.id, {
        replace: true,
        state: { created: true },
      });
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Heading eyebrow="Giriş və hesablar" title="Yeni administrator" />
      <div className="form-layout">
        <section className="panel">
          <Notice error={error} />
          <form onSubmit={submit}>
            <label>
              Ad
              <input
                name="name"
                required
                maxLength={160}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              E-poçt
              <input
                type="email"
                name="email"
                autoComplete="off"
                required
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label>
              İlkin şifrə
              <input
                type="password"
                name="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-describedby="password-help"
              />
            </label>
            <p id="password-help" className="field-help">
              12–128 simvol. Şifrəni hesab sahibi ilə etibarlı kanalla paylaşın.
              Hər cəhddən sonra bu sahə təmizlənir.
            </p>
            <div className="actions">
              <button className="primary" disabled={busy}>
                {busy ? "Yaradılır…" : "Hesabı yarat"}
              </button>
              <Link className="button" to="/admins">
                Ləğv et
              </Link>
            </div>
          </form>
        </section>
        <aside className="side-note">
          <span className="section-no">YERLİ HESAB</span>
          <h2>Giriş yalnız bu CMS üçündür.</h2>
          <p>
            Yeni hesab administrator səlahiyyəti alır. Platforma hesabları ilə
            paylaşılmır.
          </p>
          <p>E-poçt və şifrəni dəyişmək üçün bu versiyada interfeys yoxdur.</p>
        </aside>
      </div>
    </>
  );
}
function AdminDetail() {
  const { id } = useParams();
  const resource = useResource<Admin>(
    "/admins/" + encodeURIComponent(id ?? ""),
  );
  return (
    <>
      <Heading
        eyebrow="Giriş və hesablar"
        title={resource.value?.data.name ?? "Administrator"}
      />
      <Notice error={resource.error} />
      {resource.error ? (
        <button onClick={resource.retry}>Yenidən cəhd et</button>
      ) : resource.value ? (
        <AdminEditor
          key={id}
          initial={resource.value}
          onSaved={resource.setValue}
        />
      ) : (
        <Loading />
      )}
    </>
  );
}
function AdminEditor({
  initial,
  onSaved,
}: {
  initial: Resource<Admin>;
  onSaved: (v: Resource<Admin>) => void;
}) {
  const { actor, expire } = useContext(Session);
  const [base, setBase] = useState(initial),
    [name, setName] = useState(initial.data.name),
    [error, setError] = useState<unknown>(),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [confirm, setConfirm] = useState(false),
    [latest, setLatest] = useState<Resource<Admin>>();
  const dirty = name !== base.data.name;
  const clear = useUnsaved(dirty);
  const location = useLocation();
  async function save(body: { name?: string; active?: boolean }) {
    setBusy(true);
    setError(undefined);
    setNotice("");
    try {
      const v = await request<Admin>("/admins/" + base.data.id, {
        method: "PATCH",
        body,
        etag: base.etag,
      });
      setBase(v);
      onSaved(v);
      if (body.name !== undefined) {
        setName(v.data.name);
        clear();
      }
      setConfirm(false);
      setLatest(undefined);
      setNotice("Dəyişikliklər saxlanıldı.");
      if (body.active === false && base.data.id === actor.id) expire();
    } catch (e) {
      setConfirm(false);
      setError(e);
      if (e instanceof ApiError && (e.status === 412 || e.status === 428)) {
        try {
          setLatest(await request<Admin>("/admins/" + base.data.id));
        } catch (loadError) {
          setError(loadError);
        }
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="form-layout">
      <section className="panel">
        {location.state?.created ? (
          <p className="notice">
            Administrator yaradıldı. İlkin şifrə yadda saxlanılmadı.
          </p>
        ) : null}
        <Notice error={error} />
        {notice ? (
          <p className="notice" role="status">
            {notice}
          </p>
        ) : null}
        {latest ? (
          <div className="conflict">
            <h2>Serverdəki son versiya</h2>
            <p>
              Ad: <strong>{latest.data.name}</strong> ·{" "}
              {latest.data.active ? "Aktiv" : "Deaktiv"}
            </p>
            <p>
              Formanız dəyişdirilməyib. Son versiyanı əsas götürmək
              yazdıqlarınızı əvəz edəcək.
            </p>
            <button
              onClick={() => {
                setBase(latest);
                setName(latest.data.name);
                setLatest(undefined);
                setError(undefined);
                clear();
              }}
            >
              Son versiyanı formaya götür
            </button>
          </div>
        ) : null}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save({ name: name.trim() });
          }}
        >
          <label>
            Ad
            <input
              name="name"
              required
              maxLength={160}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            E-poçt
            <input readOnly value={base.data.email} />
          </label>
          <p className="field-help">
            Bu versiyada e-poçt və şifrə redaktəsi yoxdur.
          </p>
          <div className="actions">
            <button
              className="primary"
              disabled={busy || !dirty || Boolean(latest)}
            >
              {busy ? "Saxlanılır…" : "Dəyişiklikləri saxla"}
            </button>
            <Link className="button" to="/admins">
              Siyahıya qayıt
            </Link>
          </div>
        </form>
      </section>
      <aside className="panel account-panel">
        <h2>Hesabın vəziyyəti</h2>
        <span className={"pill " + (base.data.active ? "active" : "")}>
          {base.data.active ? "Aktiv" : "Deaktiv"}
        </span>
        <p>
          {base.data.id === actor.id
            ? "Bu, hazırda istifadə etdiyiniz hesabdır."
            : "Hesabın giriş imkanını buradan idarə edin."}
        </p>
        <button
          className={base.data.active ? "danger" : ""}
          disabled={busy || Boolean(latest)}
          onClick={() => setConfirm(true)}
        >
          {base.data.active ? "Deaktiv et" : "Aktiv et"}
        </button>
        <hr />
        <dl>
          <dt>Yaradılıb</dt>
          <dd>{formatDate(base.data.createdAt)}</dd>
          <dt>Versiya</dt>
          <dd>{base.data.version}</dd>
          <dt>Hesab ID-si</dt>
          <dd className="mono">{base.data.id}</dd>
        </dl>
      </aside>
      {confirm ? (
        <Confirm
          title={
            base.data.active ? "Hesab deaktiv edilsin?" : "Hesab aktiv edilsin?"
          }
          busy={busy}
          onCancel={() => setConfirm(false)}
          onConfirm={() => void save({ active: !base.data.active })}
        >
          {base.data.active
            ? "Bu hesabın bütün yerli sessiyaları bağlanacaq. Son aktiv administratorun deaktiv edilməsinə server icazə vermir."
            : "Hesab sahibi yenidən yerli giriş edə biləcək."}
        </Confirm>
      ) : null}
    </div>
  );
}
function Settings({
  onSaved,
}: {
  onSaved: (v: Resource<Installation>) => void;
}) {
  const r = useResource<Installation>("/settings");
  return (
    <>
      <Heading eyebrow="Quraşdırma" title="Tənzimləmələr" />
      <Notice error={r.error} />
      {r.error ? (
        <button onClick={r.retry}>Yenidən cəhd et</button>
      ) : r.value ? (
        <SettingsEditor initial={r.value} onSaved={onSaved} />
      ) : (
        <Loading />
      )}
    </>
  );
}
function SettingsEditor({
  initial,
  onSaved,
}: {
  initial: Resource<Installation>;
  onSaved: (v: Resource<Installation>) => void;
}) {
  const [base, setBase] = useState(initial),
    [name, setName] = useState(initial.data.siteName),
    [locales, setLocales] = useState<Locale[]>(initial.data.enabledLocales),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(),
    [latest, setLatest] = useState<Resource<Installation>>(),
    [saved, setSaved] = useState(false);
  const dirty =
    name !== base.data.siteName ||
    [...locales].sort().join() !== [...base.data.enabledLocales].sort().join();
  const clear = useUnsaved(dirty);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    setSaved(false);
    try {
      const v = await request<Installation>("/settings", {
        method: "PATCH",
        body: {
          siteName: name.trim(),
          defaultLocale: "az",
          adminLocale: "az",
          enabledLocales: locales,
        },
        etag: base.etag,
      });
      setBase(v);
      setName(v.data.siteName);
      setLocales(v.data.enabledLocales);
      clear();
      onSaved(v);
      setSaved(true);
    } catch (e) {
      setError(e);
      if (e instanceof ApiError && (e.status === 412 || e.status === 428)) {
        try {
          setLatest(await request<Installation>("/settings"));
        } catch (e) {
          setError(e);
        }
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="form-layout">
      <section className="panel">
        <Notice error={error} />
        {saved && !dirty ? (
          <p className="notice" role="status">
            Tənzimləmələr saxlanıldı.
          </p>
        ) : null}
        {latest ? (
          <div className="conflict">
            <h2>Yeni versiya mövcuddur</h2>
            <p>
              Serverdə ad: <strong>{latest.data.siteName}</strong>
              <br />
              Dillər: {latest.data.enabledLocales.join(", ")}
            </p>
            <p>
              Yazdıqlarınız formadadır. Son versiyanı götürmək onları əvəz
              edəcək.
            </p>
            <button
              onClick={() => {
                setBase(latest);
                setName(latest.data.siteName);
                setLocales(latest.data.enabledLocales);
                setLatest(undefined);
                setError(undefined);
                clear();
              }}
            >
              Son versiyanı formaya götür
            </button>
          </div>
        ) : null}
        <form onSubmit={submit}>
          <label>
            Quraşdırmanın adı
            <input
              name="siteName"
              required
              maxLength={160}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSaved(false);
              }}
            />
          </label>
          <fieldset>
            <legend>Aktiv sayt dilləri</legend>
            <p className="field-help">
              Azərbaycan dili əsas dildir və aktiv qalır.
            </p>
            {(
              [
                ["az", "Azərbaycan dili"],
                ["ru", "Русский"],
                ["en", "English"],
              ] as const
            ).map(([code, label]) => (
              <label key={code} className="checkbox">
                <input
                  type="checkbox"
                  checked={locales.includes(code)}
                  disabled={code === "az"}
                  onChange={(e) => {
                    setLocales((v) =>
                      e.target.checked
                        ? [...v, code]
                        : v.filter((l) => l !== code),
                    );
                    setSaved(false);
                  }}
                />
                {label}
                <span aria-hidden="true">{code.toUpperCase()}</span>
              </label>
            ))}
          </fieldset>
          <div className="readonly-grid">
            <label>
              Əsas dil
              <input readOnly value="Azərbaycan dili" />
            </label>
            <label>
              Panel dili
              <input readOnly value="Azərbaycan dili" />
            </label>
          </div>
          <div className="actions">
            <button
              className="primary"
              disabled={busy || !dirty || Boolean(latest)}
            >
              {busy ? "Saxlanılır…" : "Tənzimləmələri saxla"}
            </button>
            {dirty ? (
              <span className="muted">Saxlanılmamış dəyişikliklər</span>
            ) : null}
          </div>
        </form>
      </section>
      <aside className="side-note">
        <span className="section-no">QURAŞDIRMA PASPORTU</span>
        <h2>Bu CMS-in öz kimliyi var.</h2>
        <dl>
          <dt>Quraşdırma ID-si</dt>
          <dd className="mono">{base.data.id}</dd>
          <dt>Nüvə versiyası</dt>
          <dd>{base.data.coreVersion}</dd>
          <dt>Settings versiyası</dt>
          <dd>{base.data.version}</dd>
          <dt>Yaradılıb</dt>
          <dd>{formatDate(base.data.createdAt)}</dd>
        </dl>
        <p>
          Bu məlumatlar yalnız oxunur. Dil seçimi mövcud kontenti avtomatik
          tərcümə etmir.
        </p>
      </aside>
    </div>
  );
}
