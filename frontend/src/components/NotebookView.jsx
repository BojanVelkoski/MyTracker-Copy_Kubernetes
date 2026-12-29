import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, imageUrl } from '../api';
import { formatDate, formatLong, monthTitle, weekdayName } from '../dates';
import { useDates } from '../store';
import LeftNav from './LeftNav.jsx';
import RichEditor, { IMAGE_MIME } from './RichEditor.jsx';
import ImageViewer from './ImageViewer.jsx';
import DayImages from './DayImages.jsx';
import SaveStatus from './SaveStatus.jsx';
import Icon from './Icon.jsx';
import { MealsField, NotesField, SupplementsField } from './DayFields.jsx';

const NODE_MIME = 'application/x-mt-node';

/** A calendar day shown as a file with three sections. Same data as the calendar page. */
function DayFile({ date }) {
  return (
    <div className="paper-scroll">
      <div className="paper day-file">
        <section className="df-section notes">
          <h3><span className="section-icon"><Icon name="pen" size={15} /></span> Белешки <SaveStatus /></h3>
          <NotesField date={date} />
        </section>
        <section className="df-section meals">
          <h3><span className="section-icon"><Icon name="utensils" size={15} /></span> Оброци</h3>
          <MealsField date={date} />
        </section>
        <section className="df-section supplements">
          <h3><span className="section-icon"><Icon name="pill" size={15} /></span> Суплементи</h3>
          <SupplementsField date={date} />
        </section>
        <section className="df-section pictures-section">
          <DayImages date={date} />
        </section>
      </div>
    </div>
  );
}

/** Folder contents that slide open and closed instead of appearing at once. */
const COLLAPSE_MS = 280;
function Collapse({ open, children }) {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(open);
  useEffect(() => {
    if (open) {
      setMounted(true);
      // wait one frame so the closed state is painted before animating to open
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
      return () => cancelAnimationFrame(id);
    }
    setShown(false);
    const t = setTimeout(() => setMounted(false), COLLAPSE_MS);
    return () => clearTimeout(t);
  }, [open]);
  if (!mounted) return null;
  return (
    <div className={`collapse ${shown ? 'open' : ''}`}>
      <div className="collapse-inner">{children}</div>
    </div>
  );
}

function Caret({ open }) {
  return <span className={`tree-caret ${open ? 'open' : ''}`}><Icon name="chevronRight" size={14} strokeWidth={2.2} /></span>;
}

export default function NotebookView({ section, onNav, onLogout, user }) {
  const dates = useDates();
  const [nodes, setNodes] = useState([]);
  const [images, setImages] = useState([]);
  const [expanded, setExpanded] = useState(() => new Set(['cal']));
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [tabs, setTabs] = useState([]);
  const [active, setActive] = useState(null);
  const [renaming, setRenaming] = useState(null);
  const [menu, setMenu] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const [viewer, setViewer] = useState(null);
  const [titleDraft, setTitleDraft] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [marked, setMarked] = useState(null); // folder or text marked in the tree; Delete removes it
  const treeRef = useRef(null);

  const reload = useCallback(async () => {
    const [n, i] = await Promise.all([api.nodes(), api.notebookImages()]);
    setNodes(n);
    setImages(i);
  }, []);

  useEffect(() => { reload(); }, [reload]);

  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const months = useMemo(() => {
    const map = new Map();
    for (const d of dates) {
      const key = d.slice(0, 7);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(d);
    }
    return [...map.entries()]; // already newest first
  }, [dates]);

  const toggle = (key) => setExpanded((s) => {
    const next = new Set(s);
    next.has(key) ? next.delete(key) : next.add(key);
    return next;
  });
  const expand = (key) => setExpanded((s) => new Set(s).add(key));

  const openTab = (tab) => {
    setTabs((t) => (t.some((x) => x.key === tab.key) ? t : [...t, tab]));
    setActive(tab.key);
  };
  const openFile = (id) => openTab({ key: `n${id}`, kind: 'file', id });
  const openDay = (date) => openTab({ key: `d${date}`, kind: 'day', date });

  const closeTab = (key) => {
    setTabs((t) => {
      const idx = t.findIndex((x) => x.key === key);
      const next = t.filter((x) => x.key !== key);
      if (active === key) setActive(next[Math.max(0, idx - 1)]?.key ?? null);
      return next;
    });
  };

  const activeTab = tabs.find((t) => t.key === active);
  const tabTitle = (t) => (t.kind === 'day' ? formatDate(t.date) : byId.get(t.id)?.name ?? '…');

  useEffect(() => {
    if (activeTab?.kind === 'file') setTitleDraft(byId.get(activeTab.id)?.name ?? '');
  }, [activeTab?.key, byId]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Folder names from the root down to the node's parent. */
  const pathOf = (node) => {
    const parts = [];
    for (let p = node && byId.get(node.parentId); p; p = byId.get(p.parentId)) parts.unshift(p.name);
    return parts;
  };

  // ---- actions ----
  const create = async (type, parentId = selectedFolder) => {
    const node = await api.createNode(parentId, type, type === 'FOLDER' ? 'Нова папка' : 'Нов текст');
    await reload();
    if (parentId) expand(`f${parentId}`);
    if (type === 'FILE') openFile(node.id);
    setRenaming(node.id);
  };

  const rename = async (id, name) => {
    setRenaming(null);
    if (!name.trim() || name === byId.get(id)?.name) return;
    await api.updateNode(id, { name });
    reload();
  };

  /** Texts and empty folders are deleted at once; a folder with content asks first (in the app). */
  const removeNode = (node) => {
    const hasContent = nodes.some((n) => n.parentId === node.id) || images.some((i) => i.folderId === node.id);
    if (node.type === 'FOLDER' && hasContent) setPendingDelete(node);
    else deleteNode(node);
  };

  const deleteNode = async (node) => {
    setPendingDelete(null);
    const ids = await api.deleteNode(node.id);
    setTabs((t) => t.filter((x) => !(x.kind === 'file' && ids.includes(x.id))));
    if (activeTab?.kind === 'file' && ids.includes(activeTab.id)) setActive(null);
    if (ids.includes(selectedFolder)) setSelectedFolder(null);
    if (ids.includes(marked)) setMarked(null);
    reload();
  };

  // Delete key removes the marked folder or text (not while typing somewhere)
  useEffect(() => {
    if (section !== 'notebook') return undefined;
    const onKey = (e) => {
      if (e.key !== 'Delete' || marked == null || renaming != null || pendingDelete || menu) return;
      const el = document.activeElement;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      const node = byId.get(marked);
      if (!node) return;
      e.preventDefault();
      removeNode(node);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // clicking outside the tree unmarks the item
  useEffect(() => {
    const onDown = (e) => {
      if (treeRef.current && !treeRef.current.contains(e.target) && !e.target.closest?.('.context-menu, .modal-backdrop')) {
        setMarked(null);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const removeImage = async (img) => {
    if (!confirm('Да се избрише сликата?')) return;
    await api.deleteImage(img.id);
    reload();
  };

  /** Handles a drop on a folder (folderId) or on the root (null). */
  const dropOn = async (e, folderId) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(null);
    const dt = e.dataTransfer;
    const imageId = dt.getData(IMAGE_MIME);
    const nodeId = dt.getData(NODE_MIME);
    try {
      if (imageId) await api.moveImage(imageId, folderId);
      else if (nodeId) {
        if (Number(nodeId) === folderId) return;
        await api.updateNode(Number(nodeId), folderId == null ? { moveToRoot: true } : { parentId: folderId });
      } else {
        const files = [...dt.files].filter((f) => f.type.startsWith('image/'));
        if (!files.length) return;
        await api.uploadImages(files, { folderId, notebook: true });
      }
      if (folderId) expand(`f${folderId}`);
      reload();
    } catch (err) {
      alert(err.message);
    }
  };

  const acceptsDrop = (e) => {
    const t = e.dataTransfer.types;
    return t.includes('Files') || t.includes(IMAGE_MIME) || t.includes(NODE_MIME);
  };

  const showMenu = (e, items) => {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ x: e.clientX, y: e.clientY, items });
  };

  // ---- tree rendering ----
  const indent = (depth) => ({ paddingLeft: 10 + depth * 16 });

  const renderFolderContents = (parentId, depth) => {
    const kids = nodes
      .filter((n) => n.parentId === parentId)
      .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name, 'mk') : a.type === 'FOLDER' ? -1 : 1));
    const pics = images.filter((i) => (i.folderId ?? null) === parentId);
    return (
      <>
        {kids.map((n) => renderNode(n, depth))}
        {pics.map((img) => (
          <div
            key={img.id}
            className="tree-row image"
            style={indent(depth)}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData(IMAGE_MIME, img.id);
              e.dataTransfer.effectAllowed = 'copyMove';
            }}
            onClick={() => {
              const ids = pics.map((p) => p.id);
              setViewer({ ids, idx: ids.indexOf(img.id) });
            }}
            onContextMenu={(e) => showMenu(e, [
              ['Отвори', () => setViewer({ ids: [img.id], idx: 0 }), 'open'],
              ['Избриши', () => removeImage(img), 'trash', true],
            ])}
            title="Повлечи ја во отворениот текст за да ја вметнеш"
          >
            <span className="tree-caret spacer" />
            <img className="tree-thumb" src={imageUrl(img.id)} alt="" loading="lazy" />
            <span className="tree-name">{img.filename || 'слика'}</span>
          </div>
        ))}
      </>
    );
  };

  const renderNode = (n, depth) => {
    const isFolder = n.type === 'FOLDER';
    const key = `f${n.id}`;
    const open = expanded.has(key);
    const isActive = activeTab?.kind === 'file' && activeTab.id === n.id;
    return (
      <div key={n.id}>
        <div
          className={[
            'tree-row', isFolder ? 'folder' : 'file',
            dragOver === key ? 'drag-over' : '',
            isActive ? 'active' : '',
            marked === n.id ? 'marked' : '',
          ].join(' ')}
          style={indent(depth)}
          draggable={renaming !== n.id}
          onDragStart={(e) => e.dataTransfer.setData(NODE_MIME, String(n.id))}
          onDragOver={isFolder ? (e) => {
            if (acceptsDrop(e)) {
              e.preventDefault();
              e.stopPropagation();
              setDragOver(key);
            }
          } : undefined}
          onDragLeave={isFolder ? () => setDragOver((k) => (k === key ? null : k)) : undefined}
          onDrop={isFolder ? (e) => dropOn(e, n.id) : undefined}
          onMouseDown={() => setMarked(n.id)}
          onClick={() => {
            if (isFolder) {
              toggle(key);
              setSelectedFolder(n.id);
            } else openFile(n.id);
          }}
          onDoubleClick={() => setRenaming(n.id)}
          onContextMenu={(e) => showMenu(e, isFolder ? [
            ['Нова папка', () => create('FOLDER', n.id), 'folderPlus'],
            ['Нов текст', () => create('FILE', n.id), 'filePlus'],
            ['Преименувај', () => setRenaming(n.id), 'edit'],
            ['Избриши', () => removeNode(n), 'trash', true],
          ] : [
            ['Отвори', () => openFile(n.id), 'open'],
            ['Преименувај', () => setRenaming(n.id), 'edit'],
            ['Избриши', () => removeNode(n), 'trash', true],
          ])}
        >
          {isFolder ? <Caret open={open} /> : <span className="tree-caret spacer" />}
          <span className={`tree-icon ${isFolder ? 'folder' : 'file'}`}>
            <Icon name={isFolder ? 'folder' : 'file'} size={16} />
          </span>
          {renaming === n.id ? (
            <input
              className="tree-rename"
              autoFocus
              defaultValue={n.name}
              onFocus={(e) => e.target.select()}
              onClick={(e) => e.stopPropagation()}
              onBlur={(e) => rename(n.id, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.target.blur();
                if (e.key === 'Escape') setRenaming(null);
              }}
            />
          ) : (
            <span className="tree-name">{n.name}</span>
          )}
        </div>
        {isFolder && <Collapse open={open}>{renderFolderContents(n.id, depth + 1)}</Collapse>}
      </div>
    );
  };

  const activeNode = activeTab?.kind === 'file' ? byId.get(activeTab.id) : null;
  const crumbs = activeTab?.kind === 'day'
    ? ['Календар', monthTitle(Number(activeTab.date.slice(0, 4)), Number(activeTab.date.slice(5, 7)))]
    : pathOf(activeNode);

  return (
    <div className="page nb-page">
      <aside className="sidebar nb-sidebar">
        <LeftNav section={section} onNav={onNav} onLogout={onLogout} user={user} />

        <div
          className={`tree ${dragOver === 'root' ? 'drag-over' : ''}`}
          onDragOver={(e) => {
            if (acceptsDrop(e)) {
              e.preventDefault();
              setDragOver('root');
            }
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setDragOver(null);
          }}
          onDrop={(e) => dropOn(e, null)}
          ref={treeRef}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedFolder(null);
              setMarked(null);
            }
          }}
          onContextMenu={(e) => showMenu(e, [
            ['Нова папка', () => create('FOLDER', null), 'folderPlus'],
            ['Нов текст', () => create('FILE', null), 'filePlus'],
          ])}
        >
          {/* The Calendar folder is always first and cannot be deleted. */}
          <div className="tree-label">Дневник</div>
          <div className="tree-row folder calendar" style={indent(0)} onClick={() => toggle('cal')}
               onContextMenu={(e) => showMenu(e, [['Оваа папка не може да се избрише', null, 'lock']])}>
            <Caret open={expanded.has('cal')} />
            <span className="tree-icon cal"><Icon name="calendar" size={16} /></span>
            <span className="tree-name">Календар</span>
            <span className="lock" title="Не може да се избрише"><Icon name="lock" size={13} /></span>
          </div>
          <Collapse open={expanded.has('cal')}>
            <div className="tree-children">
              {months.length === 0 && <div className="tree-empty" style={indent(1)}>Сè уште нема записи</div>}
              {months.map(([key, days]) => {
                const [y, m] = key.split('-').map(Number);
                const open = expanded.has(`m${key}`);
                return (
                  <div key={key}>
                    <div className="tree-row folder" style={indent(1)} onClick={() => toggle(`m${key}`)}>
                      <Caret open={open} />
                      <span className="tree-icon folder"><Icon name="folder" size={16} /></span>
                      <span className="tree-name">{monthTitle(y, m)}</span>
                      <span className="tree-count">{days.length}</span>
                    </div>
                    <Collapse open={open}>
                      <div className="tree-children">
                        {days.map((d) => (
                          <div key={d}
                               className={`tree-row file ${activeTab?.kind === 'day' && activeTab.date === d ? 'active' : ''}`}
                               style={indent(2)} onClick={() => openDay(d)}>
                            <span className="tree-caret spacer" />
                            <span className="tree-icon day"><Icon name="file" size={16} /></span>
                            <span className="tree-name">{formatDate(d)}</span>
                          </div>
                        ))}
                      </div>
                    </Collapse>
                  </div>
                );
              })}
            </div>
          </Collapse>

          <div className="tree-label with-actions">
            Мои белешки
            <span className="tree-label-actions">
              <button className="icon-btn ghost xs" onClick={() => create('FOLDER')} title="Нова папка"><Icon name="folderPlus" size={15} /></button>
              <button className="icon-btn ghost xs" onClick={() => create('FILE')} title="Нов текст"><Icon name="filePlus" size={15} /></button>
            </span>
          </div>
          {renderFolderContents(null, 0)}
          {nodes.length === 0 && images.length === 0 && (
            <div className="tree-empty" style={indent(0)}>Креирај папка за рецепти, идеи, списоци со желби…</div>
          )}
        </div>
        <div className="tree-hint">
          <Icon name="image" size={15} />
          <span>Повлечи слики од компјутерот врз папка. Повлечи слика од дрвото врз текстот за да ја вметнеш.</span>
        </div>
      </aside>

      <main className="nb-main">
        <div className="tab-bar">
          {tabs.map((t) => (
            <div key={t.key} className={`tab ${t.key === active ? 'active' : ''}`}
                 onClick={() => setActive(t.key)} title={tabTitle(t)}
                 onAuxClick={(e) => e.button === 1 && closeTab(t.key)}>
              <Icon name={t.kind === 'day' ? 'calendar' : 'file'} size={14} />
              <span className="tab-title">{tabTitle(t)}</span>
              <button className="tab-close" onClick={(e) => { e.stopPropagation(); closeTab(t.key); }} title="Затвори">
                <Icon name="x" size={13} strokeWidth={2.4} />
              </button>
            </div>
          ))}
          <button className="tab-new" onClick={() => create('FILE')} title="Нов текст"><Icon name="plus" size={16} /></button>
        </div>

        {activeTab && (
          <div className="doc-head">
            <div className="crumbs">
              <Icon name="book" size={13} /> Тетратка
              {crumbs.map((c, i) => <span key={i}><Icon name="chevronRight" size={12} /> {c}</span>)}
            </div>
            {activeTab.kind === 'file' ? (
              <input className="doc-title" value={titleDraft} placeholder="Наслов"
                     onChange={(e) => setTitleDraft(e.target.value)}
                     onBlur={() => rename(activeTab.id, titleDraft)}
                     onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} />
            ) : (
              <div className="doc-title static">
                {formatLong(activeTab.date)} <span>{weekdayName(activeTab.date)}</span>
              </div>
            )}
          </div>
        )}

        <div className="nb-content">
          {!activeTab && (
            <div className="empty-state">
              <span className="empty-icon"><Icon name="book" size={30} /></span>
              <h3>Нема отворен текст</h3>
              <p>Избери текст од левата страна или креирај нов за рецепт, идеја или список со желби.</p>
              <div className="empty-actions">
                <button className="btn btn-primary" onClick={() => create('FILE', null)}><Icon name="filePlus" size={16} /> Нов текст</button>
                <button className="btn btn-ghost" onClick={() => create('FOLDER', null)}><Icon name="folderPlus" size={16} /> Нова папка</button>
              </div>
            </div>
          )}
          {/* Every open tab stays mounted; only the active one is visible. */}
          {tabs.map((t) => (
            <div key={t.key} className={`tab-page ${t.key === active ? '' : 'hidden'}`}>
              {t.kind === 'file' ? <RichEditor nodeId={t.id} /> : <DayFile date={t.date} />}
            </div>
          ))}
        </div>
      </main>

      {menu && (
        <>
          <div className="menu-backdrop" onMouseDown={() => setMenu(null)}
               onContextMenu={(e) => { e.preventDefault(); setMenu(null); }} />
          <div className="context-menu" style={{ left: Math.min(menu.x, window.innerWidth - 230), top: Math.min(menu.y, window.innerHeight - 200) }}>
            {menu.items.map(([label, fn, icon, danger]) => (
              <button key={label} disabled={!fn} className={danger ? 'danger' : ''}
                      onClick={() => { setMenu(null); fn?.(); }}>
                {icon && <Icon name={icon} size={15} />} {label}
              </button>
            ))}
          </div>
        </>
      )}
      {viewer && <ImageViewer ids={viewer.ids} start={viewer.idx} onClose={() => setViewer(null)} />}
      {pendingDelete && (
        <div className="modal-backdrop" onMouseDown={() => setPendingDelete(null)}>
          <div className="modal confirm" onMouseDown={(e) => e.stopPropagation()}
               onKeyDown={(e) => e.key === 'Escape' && setPendingDelete(null)}>
            <span className="modal-mark danger"><Icon name="trash" size={22} /></span>
            <h2>Избриши папка?</h2>
            <p className="modal-sub">
              Папката <b>„{pendingDelete.name}“</b> и сè што е во неа ќе се избрише.
            </p>
            <div className="confirm-actions">
              <button className="btn btn-ghost" autoFocus onClick={() => setPendingDelete(null)}>Откажи</button>
              <button className="btn btn-danger" onClick={() => deleteNode(pendingDelete)}>Избриши</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
