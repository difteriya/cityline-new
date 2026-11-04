import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  closestCenter,
  DragOverlay,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  PageRenderer,
  coreManifests,
  manifestFor,
  createSection,
  addSection,
  duplicateSection,
  reorderSection,
  importPage,
  exportPage,
  validatePage,
  localeReport,
  resolveField,
  MAX_JSON_BYTES,
  type Page,
  type Section,
  type Locale,
  type Manifest,
  type RendererExtension,
} from "@cityline/page-renderer";
import {
  changeHistory,
  historyOf,
  undo,
  redo,
  type History,
} from "./history.js";
export interface ChangeMeta {
  dirty: boolean;
  source:
    | "edit"
    | "add"
    | "reorder"
    | "duplicate"
    | "remove"
    | "import"
    | "undo"
    | "redo";
  canPublish: boolean;
}
export interface PageBuilderProps {
  value: Page;
  onChange: (page: Page, meta: ChangeMeta) => void;
  savedValue?: Page;
  extensions?: readonly RendererExtension[];
  onDirtyChange?: (dirty: boolean) => void;
  persistence?:'file'|'cms';
  toolbarActions?:ReactNode;
}
function PaletteItem({
  manifest,
  onAdd,
}: {
  manifest: Manifest;
  onAdd: () => void;
}) {
  const drag = useDraggable({ id: "palette:" + manifest.type });
  return (
    <div
      className="pb-palette-card"
      ref={drag.setNodeRef}
      style={{ opacity: drag.isDragging ? 0.4 : 1 }}
    >
      <button
        className="pb-grip"
        ref={drag.setActivatorNodeRef}
        {...drag.listeners}
        {...drag.attributes}
        aria-label={`${manifest.label} bölməsini sürüklə`}
      >
        ⠿
      </button>
      <button
        className="pb-add"
        aria-label={`${manifest.label} əlavə et`}
        onClick={onAdd}
      >
        <strong>{manifest.label}</strong>
        <small>{manifest.description}</small>
        <span aria-hidden="true">＋</span>
      </button>
    </div>
  );
}
function SortableItem({
  section,
  index,
  selected,
  onSelect,
  onMove,
}: {
  section: Section;
  index: number;
  selected: boolean;
  onSelect: () => void;
  onMove: (to: number) => void;
}) {
  const drag = useSortable({ id: section.id });
  return (
    <li
      ref={drag.setNodeRef}
      className={selected ? "pb-row is-selected" : "pb-row"}
      style={{
        transform: CSS.Transform.toString(drag.transform),
        transition: drag.transition,
        opacity: drag.isDragging ? 0.3 : 1,
      }}
    >
      <button
        className="pb-grip"
        ref={drag.setActivatorNodeRef}
        {...drag.attributes}
        {...drag.listeners}
        aria-label={`${index + 1}. bölməni daşı`}
      >
        ⠿
      </button>
      <button
        className="pb-row-title"
        onClick={onSelect}
        aria-pressed={selected}
      >
        <span>{String(index + 1).padStart(2, "0")}</span>
        {coreManifests.find((m) => m.type === section.type)?.label ??
          section.type}
      </button>
      <div className="pb-arrows">
        <button
          aria-label={`${index + 1}. bölməni yuxarı`}
          disabled={index === 0}
          onClick={() => onMove(index - 1)}
        >
          ↑
        </button>
        <button
          aria-label={`${index + 1}. bölməni aşağı`}
          onClick={() => onMove(index + 1)}
        >
          ↓
        </button>
      </div>
    </li>
  );
}
function DropList({ children }: { children: ReactNode }) {
  const drop = useDroppable({ id: "section-list" });
  return (
    <ol
      ref={drop.setNodeRef}
      className={`pb-list ${drop.isOver ? "is-over" : ""}`}
    >
      {children}
    </ol>
  );
}
function Confirm({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="pb-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      aria-labelledby="pb-confirm-title"
    >
      <h2 id="pb-confirm-title">Bölmə silinsin?</h2>
      <p>Bu addımı geri almaq mümkündür.</p>
      <div className="pb-button-row">
        <button autoFocus onClick={onCancel}>
          Ləğv et
        </button>
        <button className="pb-danger" onClick={onConfirm}>
          Bölməni sil
        </button>
      </div>
    </dialog>
  );
}
export function PageBuilder({
  value,
  onChange,
  savedValue,
  extensions = [],
  onDirtyChange,
  persistence='file',
  toolbarActions,
}: PageBuilderProps) {
  const [moduleSearch,setModuleSearch]=useState('');
  const [history, setHistory] = useState<History>(() => historyOf(value));
  const historyRef = useRef(history);
  historyRef.current = history;
  const [selected, setSelected] = useState<string | undefined>(
    value.sections[0]?.id,
  );
  const [locale, setLocale] = useState<Locale>("az");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [preview, setPreview] = useState(false);
  const [remove, setRemove] = useState(false);
  const [message, setMessage] = useState("");
  const [dragLabel, setDragLabel] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<HTMLHeadingElement>(null);
  const editGroup = useRef(0);
  const baseline = useRef(exportPage(savedValue ?? value));
  const registry = [...coreManifests, ...extensions.map((e) => e.manifest)];
  const baselineValue = savedValue ? exportPage(savedValue) : baseline.current;
  useEffect(() => {
    if (exportPage(value) !== exportPage(historyRef.current.present)) {
      const next = historyOf(value);
      historyRef.current = next;
      setHistory(next);
      setSelected(value.sections[0]?.id);
    }
  }, [value]);
  const dirty = exportPage(value) !== baselineValue;
  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);
  const section = value.sections.find((s) => s.id === selected);
  const manifest = section ? manifestFor(section, registry) : undefined;
  const validation = validatePage(value, registry);
  const report = localeReport(value, locale, false, registry);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 7 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  function commit(page: Page, source: ChangeMeta["source"], group?: string) {
    const next = changeHistory(historyRef.current, page, group);
    if (next === historyRef.current) return;
    historyRef.current = next;
    setHistory(next);
    onChange(next.present, {
      dirty: exportPage(next.present) !== baselineValue,
      source,
      canPublish: validatePage(next.present, registry).canPublish,
    });
  }
  function travel(direction: "undo" | "redo") {
    const next =
      direction === "undo"
        ? undo(historyRef.current)
        : redo(historyRef.current);
    if (next === historyRef.current) return;
    historyRef.current = next;
    setHistory(next);
    if (!next.present.sections.some((s) => s.id === selected))
      setSelected(next.present.sections[0]?.id);
    onChange(next.present, {
      dirty: exportPage(next.present) !== baselineValue,
      source: direction,
      canPublish: validatePage(next.present, registry).canPublish,
    });
    setMessage(
      direction === "undo"
        ? "Dəyişiklik geri alındı"
        : "Dəyişiklik bərpa edildi",
    );
  }
  function add(type: string, index = value.sections.length) {
    try {
      const s = createSection(type, crypto.randomUUID(), registry);
      commit(addSection(value, s, index), "add");
      setSelected(s.id);
      setMessage("Yeni bölmə əlavə edildi");
    } catch {
      setMessage("Ən çox 60 bölmə əlavə edilə bilər");
    }
  }
  function move(from: number, to: number) {
    const next = reorderSection(value, from, to);
    commit(next, "reorder");
    if (next !== value) setMessage(`Bölmə ${to + 1}. yerə köçürüldü`);
  }
  function endDrag(event: DragEndEvent) {
    setDragLabel("");
    const { active, over } = event;
    if (!over) return;
    const from = value.sections.findIndex((s) => s.id === active.id);
    const to =
      over.id === "section-list"
        ? value.sections.length - 1
        : value.sections.findIndex((s) => s.id === over.id);
    if (String(active.id).startsWith("palette:"))
      add(String(active.id).slice(8), to < 0 ? value.sections.length : to);
    else if (from >= 0 && to >= 0) move(from, to);
  }
  function update(patch: Partial<Section>, group?: string) {
    if (!section) return;
    commit(
      {
        ...value,
        sections: value.sections.map((s) =>
          s.id === section.id ? { ...s, ...patch } : s,
        ),
      },
      "edit",
      group,
    );
  }
  async function readFile(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_JSON_BYTES) {
      setMessage("JSON 256 KiB həddini aşır");
      return;
    }
    const result = importPage(await file.text(), registry);
    if (result.page) {
      commit(result.page, "import");
      setSelected(result.page.sections[0]?.id);
      setMessage(
        result.diagnostics.length
          ? "İdxal edildi; naməlum bölmələr qorundu, yayım bloklanır"
          : "JSON idxal edildi",
      );
    } else
      setMessage(
        result.diagnostics.map((d) => `${d.path}: ${d.message}`).join("; "),
      );
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([exportPage(value)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `page-${value.pageId.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 64)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage(persistence==='file'?"JSON faylı ixrac edildi. Davamlı saxlama bu fayldır.":"JSON ehtiyat nüsxəsi ixrac edildi.");
  }
  const controls = (
    <>
      <label className="pb-locale">
        Mətn dili{" "}
        <select
          value={locale}
          onChange={(e) => {
            editGroup.current++;
            setLocale(e.target.value as Locale);
          }}
        >
          <option value="az">AZ · Azərbaycan</option>
          <option value="ru">RU · Русский</option>
          <option value="en">EN · English</option>
        </select>
      </label>
      <div className="pb-segment" aria-label="Görünüş ölçüsü">
        <button
          aria-pressed={device === "desktop"}
          onClick={() => setDevice("desktop")}
        >
          Masaüstü
        </button>
        <button
          aria-pressed={device === "mobile"}
          onClick={() => setDevice("mobile")}
        >
          Mobil
        </button>
      </div>
    </>
  );
  if (preview)
    return (
      <div className="pb-shell">
        <div className="pb-preview-toolbar">
          <button onClick={() => setPreview(false)}>← Redaktora qayıt</button>
          {controls}
          <span>Yalnız görünüş · yayımlanmayıb</span>
        </div>
        <div className={`pb-preview-page ${device}`}>
          <PageRenderer page={value} locale={locale} extensions={extensions} />
        </div>
      </div>
    );
  return (
    <div className="pb-shell">
      <a className="pb-skip" href="#pb-canvas">
        Səhifəyə keç
      </a>
      <header className="pb-header">
        <div>
          <span className="pb-brand">
            idarə<span>.</span>
          </span>
          <span className="pb-divider" />
          <strong>Səhifə qurucusu</strong>
        </div>
        <div className="pb-button-row">
          {toolbarActions}
          <button
            disabled={!history.past.length}
            onClick={() => travel("undo")}
          >
            ↶ Geri al
          </button>
          <button
            disabled={!history.future.length}
            onClick={() => travel("redo")}
          >
            ↷ Təkrar et
          </button>
          <button onClick={() => setPreview(true)}>Önizləmə ↗</button>
          <button className="pb-primary" onClick={download}>
            JSON ixrac et
          </button>
        </div>
      </header>
      <div className="pb-notice">
        <span className="pb-dot" />
        <strong>
          {dirty ? "Yadda saxlanmamış dəyişikliklər" : "Yerli qaralama"}
        </strong>
        <span>
          {persistence==='cms'?'Dəyişikliklər önbaxışda dərhal görünür. Qaralamanı saxlayın, sonra yayımlayın.':'Yaddaşda işləyir. Yeniləndikdə sıfırlanır. Davam etmək üçün JSON ixrac edin.'}
        </span>
        <button onClick={() => fileRef.current?.click()}>JSON idxal et</button>
        <input
          ref={fileRef}
          aria-label="JSON faylı"
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            void readFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={(e) => {
          editGroup.current++;
          setDragLabel(
            String(e.active.id).startsWith("palette:")
              ? "Yeni bölmə"
              : "Bölmə daşınır",
          );
        }}
        onDragEnd={endDrag}
        onDragCancel={() => {
          setDragLabel("");
          setMessage("Daşıma ləğv edildi");
        }}
        accessibility={{
          screenReaderInstructions: {
            draggable:
              "Daşımaq üçün boşluq düyməsinə basın. Ox düymələri ilə yer seçin. Yenidən boşluqla təsdiqləyin, Escape ilə ləğv edin.",
          },
          announcements: {
            onDragStart: () => "Daşıma başladı. Oxlarla yer seçin.",
            onDragOver: ({ over }) =>
              over ? "Yeni yer seçildi" : "Bölmə siyahısına keçin",
            onDragEnd: () => "Daşıma tamamlandı",
            onDragCancel: () => "Daşıma ləğv edildi",
          },
        }}
      >
        <div className="pb-workspace">
          <aside className="pb-library" aria-label="Bölmə kitabxanası">
            <p className="pb-kicker">QURULUŞ</p>
            <h2 ref={addRef} tabIndex={-1}>
              Bölmələr <span>{value.sections.length}</span>
            </h2>
            <p className="pb-muted">
              Hazır bölmə əlavə edin, sonra mətnini uyğunlaşdırın.
            </p>
            <input className="pb-module-search" aria-label="Modul axtar" placeholder="Modul axtar…" value={moduleSearch} onChange={e=>setModuleSearch(e.target.value)}/>
            <div className="pb-palette">
              {registry.filter(m=>m.label.toLocaleLowerCase('az').includes(moduleSearch.toLocaleLowerCase('az'))).map((m) => (
                <PaletteItem
                  key={m.type}
                  manifest={m}
                  onAdd={() => add(m.type)}
                />
              ))}
            </div>
            <h3>Səhifədəki sıra</h3>
            <p className="pb-help">
              ⠿ tutacağından sürükləyin. Klaviatura: boşluq → oxlar → boşluq.
            </p>
            <SortableContext
              items={value.sections.map((s) => s.id)}
              strategy={verticalListSortingStrategy}
            >
              <DropList>
                {value.sections.map((s, i) => (
                  <SortableItem
                    key={s.id}
                    section={s}
                    index={i}
                    selected={s.id === selected}
                    onSelect={() => {
                      editGroup.current++;
                      setSelected(s.id);
                    }}
                    onMove={(to) => move(i, to)}
                  />
                ))}
              </DropList>
            </SortableContext>
            {!value.sections.length ? (
              <p className="pb-empty">
                İlk bölməni bura sürükləyin və ya yuxarıdan seçin.
              </p>
            ) : null}
          </aside>
          <main className="pb-canvas-panel" id="pb-canvas">
            <div className="pb-canvas-toolbar">{controls}</div>
            <div className="pb-canvas-caption">
              <span>CANLI GÖRÜNÜŞ</span>
              <span>
                {locale.toUpperCase()} ·{" "}
                {report.fallbacks.length
                  ? "AZ fallback mövcuddur"
                  : "Mətn mənbəyi seçilmiş dildədir"}
              </span>
            </div>
            <div
              className={`pb-canvas ${device}`}
              data-selected-section={selected}
              onClick={(e) => {
                const target = (e.target as HTMLElement).closest<HTMLElement>(
                  "[data-section-id]",
                );
                if (target?.dataset.sectionId) {
                  editGroup.current++;
                  setSelected(target.dataset.sectionId);
                }
              }}
            >
              <PageRenderer
                page={value}
                locale={locale}
                extensions={extensions}
              />
              {!value.sections.length ? (
                <div className="pb-blank">
                  <span>＋</span>
                  <h2>Səhifəniz buradan başlayır</h2>
                  <p>Soldan bir bölmə əlavə edin.</p>
                </div>
              ) : null}
            </div>
            <p className="pb-footnote">
              Görünüş məxfilik nəzarəti deyil. SEO üçün dil təsdiqi ayrıca CMS
              əməliyyatıdır.
            </p>
          </main>
          <aside className="pb-inspector" aria-label="Bölmə parametrləri">
            <p className="pb-kicker">SEÇİLMİŞ BÖLMƏ</p>
            <h2>{manifest?.label ?? section?.type ?? "Bölmə seçin"}</h2>
            {section ? (
              <>
                <div className="pb-meta">
                  <span>v{section.componentVersion}</span>
                  <code title={section.id}>{section.id.slice(0, 8)}</code>
                </div>
                {manifest ? (
                  <div className="pb-fields">
                    {manifest.controls.map((c) => {
                      const own = c.localized
                        ? section.localizedProps[locale]?.[c.key]
                        : section.props[c.key];
                      const resolved = c.localized
                        ? resolveField(section, c.key, locale)
                        : undefined;
                      const id = "field-" + c.key;
                      return (
                        <div className="pb-field" key={c.key}>
                          <label htmlFor={id}>
                            {c.label}
                            {c.required ? (
                              <span aria-label="tələb olunur"> *</span>
                            ) : null}
                          </label>
                          {c.kind === "textarea" ? (
                            <textarea
                              id={id}
                              value={typeof own === "string" ? own : ""}
                              placeholder={
                                resolved?.fallback
                                  ? `AZ: ${resolved.value}`
                                  : undefined
                              }
                              rows={4}
                              maxLength={12000}
                              onFocus={() => editGroup.current++}
                              onChange={(e) =>
                                update(
                                  {
                                    localizedProps: {
                                      ...section.localizedProps,
                                      [locale]: {
                                        ...section.localizedProps[locale],
                                        [c.key]: e.target.value,
                                      },
                                    },
                                  },
                                  `${section.id}:${locale}:${c.key}:${editGroup.current}`,
                                )
                              }
                            />
                          ) : (
                            <input
                              id={id}
                              type="text"
                              value={typeof own === "string" ? own : ""}
                              placeholder={
                                resolved?.fallback
                                  ? `AZ: ${resolved.value}`
                                  : undefined
                              }
                              maxLength={c.kind === "url" ? 2048 : 12000}
                              onFocus={() => editGroup.current++}
                              onChange={(e) =>
                                c.localized
                                  ? update(
                                      {
                                        localizedProps: {
                                          ...section.localizedProps,
                                          [locale]: {
                                            ...section.localizedProps[locale],
                                            [c.key]: e.target.value,
                                          },
                                        },
                                      },
                                      `${section.id}:${locale}:${c.key}:${editGroup.current}`,
                                    )
                                  : update(
                                      {
                                        props: {
                                          ...section.props,
                                          [c.key]: e.target.value,
                                        },
                                      },
                                      `${section.id}:${c.key}:${editGroup.current}`,
                                    )
                              }
                            />
                          )}{" "}
                          {resolved?.fallback ? (
                            <small className="pb-fallback">
                              AZ mənbə göstərilir; bu dildə tərcümə yazılmayıb.
                            </small>
                          ) : null}
                          {c.localized && locale !== "az" ? (
                            <button
                              className="pb-text-button"
                              onClick={() =>
                                update({
                                  localizedProps: {
                                    ...section.localizedProps,
                                    [locale]: {
                                      ...section.localizedProps[locale],
                                      [c.key]: null,
                                    },
                                  },
                                })
                              }
                            >
                              AZ mənbəyə qaytar
                            </button>
                          ) : null}
                          {!c.required ? (
                            <small>Boş dəyər qəsdən boş saxlanır.</small>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="pb-warning">
                    Bu komponent tanınmır. JSON saxlanır, yayım bloklanır.
                  </p>
                )}
                <fieldset className="pb-visibility">
                  <legend>Görünmə</legend>
                  {(["desktop", "mobile"] as const).map((v) => (
                    <label key={v}>
                      <input
                        type="checkbox"
                        checked={section.visibility[v]}
                        onChange={(e) =>
                          update({
                            visibility: {
                              ...section.visibility,
                              [v]: e.target.checked,
                            },
                          })
                        }
                      />
                      {v === "desktop" ? "Masaüstü" : "Mobil"}
                    </label>
                  ))}
                </fieldset>
                <div className="pb-button-row pb-section-actions">
                  <button
                    onClick={() => {
                      try {
                        const next = duplicateSection(value, section.id);
                        commit(next, "duplicate");
                        setSelected(
                          next.sections[
                            next.sections.findIndex(
                              (s) => s.id === section.id,
                            ) + 1
                          ].id,
                        );
                        setMessage("Bölmənin surəti yaradıldı");
                      } catch {
                        setMessage("60 bölmə həddi");
                      }
                    }}
                  >
                    Surətini yarat
                  </button>
                  <button
                    className="pb-danger-quiet"
                    onClick={() => setRemove(true)}
                  >
                    Sil
                  </button>
                </div>
              </>
            ) : (
              <p className="pb-muted">
                Siyahıdan redaktə etmək istədiyiniz bölməni seçin.
              </p>
            )}
            <div className="pb-validation">
              <h3>JSON yoxlaması</h3>
              <p>
                {validation.canPublish
                  ? "Struktur uyğundur"
                  : "Düzəliş tələb olunur"}
              </p>
              <small>Bu nəticə backend yayım icazəsi deyil.</small>
              {validation.diagnostics.map((d, i) => (
                <p className="pb-warning" key={i}>
                  <code>{d.path}</code>
                  <br />
                  {d.message}
                </p>
              ))}
            </div>
          </aside>
        </div>
        <DragOverlay>
          {dragLabel ? (
            <div className="pb-drag-overlay">{dragLabel}</div>
          ) : null}
        </DragOverlay>
      </DndContext>
      <div role="status" aria-live="polite" className="pb-status">
        {message ||
          (persistence==='cms'?"Canlı önbaxış · qaralamanı saxlayıb yayımlayın.":"Hazırdır · dəyişikliklər yalnız bu səhifənin yaddaşındadır.")}
      </div>
      {remove ? (
        <Confirm
          onCancel={() => setRemove(false)}
          onConfirm={() => {
            const id = section?.id;
            const remaining = value.sections.filter((s) => s.id !== id);
            commit({ ...value, sections: remaining }, "remove");
            setSelected(remaining[0]?.id);
            setRemove(false);
            setMessage("Bölmə silindi");
            requestAnimationFrame(() => addRef.current?.focus());
          }}
        />
      ) : null}
    </div>
  );
}
