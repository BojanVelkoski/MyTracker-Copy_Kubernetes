import { useCallback, useEffect, useRef, useState } from 'react';
import { api, imageUrl } from '../api';
import Icon from './Icon.jsx';
import SaveStatus from './SaveStatus.jsx';

export const IMAGE_MIME = 'application/x-mt-image';

const FONTS = ['Arial', 'Georgia', 'Times New Roman', 'Courier New', 'Verdana', 'Trebuchet MS', 'Comic Sans MS'];
const SIZES = [['1', 'Многу мала'], ['2', 'Мала'], ['3', 'Нормална'], ['4', 'Средна'], ['5', 'Голема'], ['6', 'Многу голема'], ['7', 'Огромна']];

function tableHtml(rows, cols) {
  const row = `<tr>${'<td><br></td>'.repeat(cols)}</tr>`;
  return `<table class="nb-table"><tbody>${row.repeat(rows)}</tbody></table><p><br></p>`;
}

/** Color input that reports only the final choice (when the picker closes). */
function ColorPick({ value, onPick, title }) {
  const ref = useRef(null);
  const cb = useRef(onPick);
  cb.current = onPick;
  useEffect(() => {
    const el = ref.current;
    const h = () => cb.current(el.value);
    el.addEventListener('change', h);
    return () => el.removeEventListener('change', h);
  }, []);
  return <input ref={ref} className="swatch" type="color" defaultValue={value} title={title} />;
}

function rangeFromPoint(x, y) {
  if (document.caretRangeFromPoint) return document.caretRangeFromPoint(x, y);
  const pos = document.caretPositionFromPoint?.(x, y);
  if (!pos) return null;
  const r = document.createRange();
  r.setStart(pos.offsetNode, pos.offset);
  r.collapse(true);
  return r;
}

/** Rich-text file of the notebook. Saves itself shortly after every change. */
export default function RichEditor({ nodeId }) {
  const ref = useRef(null);
  const saved = useRef(null);
  const timer = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState('');
  const [color, setColor] = useState('#d00000');
  const [highlight, setHighlight] = useState('#ffff00');
  const [menu, setMenu] = useState(null); // { x, y, cell, rows, cols }

  useEffect(() => {
    let alive = true;
    api.getNode(nodeId).then((n) => {
      if (!alive) return;
      ref.current.innerHTML = n.content || '';
      setLoaded(true);
    });
    return () => { alive = false; };
  }, [nodeId]);

  const save = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = null;
    if (!ref.current) return;
    setStatus('saving');
    api.updateNode(nodeId, { content: ref.current.innerHTML })
      .then(() => setStatus('saved'))
      .catch(() => setStatus('error'));
  }, [nodeId]);

  /*
   * A line holding a picture is as tall as the picture, and the caret sits at its bottom.
   * After Enter / Backspace / Delete the browser scrolls that caret into view, so the page
   * jumps. On such lines we keep the view where it was; only the picture moves.
   */
  const keepView = useRef(null);
  const caretOnPictureLine = () => {
    const sel = document.getSelection();
    if (!sel.rangeCount) return false;
    const { startContainer: node, startOffset } = sel.getRangeAt(0);
    if (!ref.current.contains(node)) return false;
    if (node === ref.current) {
      const near = [node.childNodes[startOffset], node.childNodes[startOffset - 1]];
      return near.some((n) => n?.nodeName === 'IMG');
    }
    const el = node.nodeType === 1 ? node : node.parentElement;
    const block = el.closest('p, div, li, td, h1, h2, h3, h4, blockquote');
    const scope = block && ref.current.contains(block) && block !== ref.current ? block : el;
    return scope.nodeName === 'IMG' || !!scope.querySelector('img');
  };
  const onKeyDown = (e) => {
    keepView.current = null;
    if (!['Enter', 'Backspace', 'Delete'].includes(e.key)) return;
    const scroller = ref.current.closest('.paper-scroll');
    if (scroller && caretOnPictureLine()) keepView.current = { scroller, top: scroller.scrollTop };
  };
  const holdView = () => {
    const keep = keepView.current;
    keepView.current = null;
    if (!keep) return;
    const restore = () => { keep.scroller.scrollTop = keep.top; };
    restore();
    // the browser may scroll to the caret a little later, so hold the position for a moment
    const onScroll = () => restore();
    keep.scroller.addEventListener('scroll', onScroll);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      restore();
      keep.scroller.removeEventListener('scroll', onScroll);
    }));
  };

  const changed = () => {
    holdView();
    setStatus('saving');
    clearTimeout(timer.current);
    timer.current = setTimeout(save, 700);
  };

  // save pending changes when the tab is closed or the page is left
  useEffect(() => {
    const flush = () => timer.current && save();
    window.addEventListener('beforeunload', flush);
    return () => {
      window.removeEventListener('beforeunload', flush);
      flush();
    };
  }, [save]);

  // remember the selection, so toolbar controls that take focus can still format it
  useEffect(() => {
    const onSel = () => {
      const sel = document.getSelection();
      if (sel.rangeCount && ref.current?.contains(sel.anchorNode)) saved.current = sel.getRangeAt(0).cloneRange();
    };
    document.addEventListener('selectionchange', onSel);
    return () => document.removeEventListener('selectionchange', onSel);
  }, []);

  const restore = () => {
    ref.current.focus();
    if (saved.current) {
      const sel = document.getSelection();
      sel.removeAllRanges();
      sel.addRange(saved.current);
    }
  };

  const exec = (cmd, value = null) => {
    restore();
    document.execCommand('styleWithCSS', false, true);
    document.execCommand(cmd, false, value);
    changed();
  };

  const insertHtml = (html) => exec('insertHTML', html);

  const insertImages = (ids) => insertHtml(ids.map((id) => `<img src="${imageUrl(id)}" alt="">`).join(''));

  const onDrop = async (e) => {
    const dt = e.dataTransfer;
    const imageId = dt.getData(IMAGE_MIME);
    const files = [...dt.files].filter((f) => f.type.startsWith('image/'));
    if (!imageId && !files.length) return; // let the browser move text/pictures inside the editor
    e.preventDefault();
    const r = rangeFromPoint(e.clientX, e.clientY);
    if (r && ref.current.contains(r.startContainer)) saved.current = r;
    if (imageId) insertImages([imageId]);
    else {
      const metas = await api.uploadImages(files);
      insertImages(metas.map((m) => m.id));
    }
  };

  const onContextMenu = (e) => {
    e.preventDefault();
    // with text marked, offer actions for that text instead of the table menu
    const sel = document.getSelection();
    if (sel.rangeCount && !sel.isCollapsed && ref.current.contains(sel.anchorNode)) {
      saved.current = sel.getRangeAt(0).cloneRange();
      setMenu({ x: e.clientX, y: e.clientY, selection: true });
      return;
    }
    const cell = e.target.closest?.('td, th');
    setMenu({ x: e.clientX, y: e.clientY, cell: cell && ref.current.contains(cell) ? cell : null, rows: 3, cols: 3 });
  };

  /** copy / cut / delete the marked text (same as Ctrl+C, Ctrl+X, Del) */
  const selectionOp = (cmd) => {
    setMenu(null);
    restore();
    document.execCommand(cmd);
    if (cmd !== 'copy') changed();
  };

  const tableOp = (op) => {
    const cell = menu.cell;
    const row = cell.parentElement;
    const table = cell.closest('table');
    const idx = cell.cellIndex;
    if (op === 'row') {
      const tr = document.createElement('tr');
      for (let i = 0; i < row.cells.length; i++) tr.insertCell().innerHTML = '<br>';
      row.after(tr);
    } else if (op === 'col') {
      for (const r of table.rows) r.insertCell(Math.min(idx + 1, r.cells.length)).innerHTML = '<br>';
    } else if (op === 'delRow') {
      row.remove();
      if (!table.rows.length) table.remove();
    } else if (op === 'delCol') {
      for (const r of [...table.rows]) r.cells[idx]?.remove();
      if (!table.rows[0]?.cells.length) table.remove();
    } else if (op === 'delTable') {
      table.remove();
    }
    setMenu(null);
    changed();
  };

  const noFocus = (e) => e.preventDefault(); // keep the selection when a toolbar button is clicked

  const openTableMenu = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setMenu({ x: r.left, y: r.bottom + 6, cell: null, rows: 3, cols: 3 });
  };

  const Btn = ({ cmd, value, title, children, onClick }) => (
    <button className="tb-btn" onMouseDown={noFocus} onClick={onClick || (() => exec(cmd, value))} title={title}>
      {children}
    </button>
  );

  return (
    <div className="rich">
      <div className="toolbar">
        <div className="tb-group">
          <Btn cmd="bold" title="Задебелено (Ctrl+B)"><b>B</b></Btn>
          <Btn cmd="italic" title="Накосено (Ctrl+I)"><i className="serif">I</i></Btn>
          <Btn cmd="underline" title="Подвлечено (Ctrl+U)"><u>U</u></Btn>
          <Btn cmd="strikeThrough" title="Прецртано"><s>S</s></Btn>
        </div>
        <div className="tb-group">
          <select className="tb-select" title="Фонт" defaultValue="" onChange={(e) => { exec('fontName', e.target.value); e.target.value = ''; }}>
            <option value="" disabled>Фонт</option>
            {FONTS.map((f) => <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>)}
          </select>
          <select className="tb-select" title="Големина" defaultValue="" onChange={(e) => { exec('fontSize', e.target.value); e.target.value = ''; }}>
            <option value="" disabled>Големина</option>
            {SIZES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className="tb-group">
          <Btn cmd="foreColor" value={color} title="Боја на текст">
            <span className="color-a" style={{ '--c': color }}>A</span>
          </Btn>
          <ColorPick value={color} title="Избери боја на текст"
                     onPick={(c) => { setColor(c); exec('foreColor', c); }} />
          <Btn cmd="hiliteColor" value={highlight} title="Маркер">
            <span className="marker" style={{ '--c': highlight }}><Icon name="highlighter" size={16} /></span>
          </Btn>
          <ColorPick value={highlight} title="Избери боја на маркерот"
                     onPick={(c) => { setHighlight(c); exec('hiliteColor', c); }} />
          <Btn cmd="hiliteColor" value="transparent" title="Отстрани маркер"><Icon name="eraser" size={16} /></Btn>
        </div>
        <div className="tb-group">
          <Btn cmd="insertUnorderedList" title="Листа"><Icon name="list" size={17} /></Btn>
          <Btn cmd="insertOrderedList" title="Нумерирана листа"><Icon name="listOrdered" size={17} /></Btn>
          <Btn title="Вметни табела (или десен клик)" onClick={openTableMenu}><Icon name="table" size={17} /></Btn>
          <Btn cmd="removeFormat" title="Исчисти форматирање"><Icon name="clearFormat" size={17} /></Btn>
        </div>
        <span className="tb-status"><SaveStatus state={status || 'idle'} /></span>
      </div>

      <div className="paper-scroll">
      <div
        ref={ref}
        className="rich-content paper"
        contentEditable={loaded}
        suppressContentEditableWarning
        onInput={changed}
        onKeyDown={onKeyDown}
        onDragOver={(e) => {
          const t = e.dataTransfer.types;
          if (t.includes(IMAGE_MIME) || t.includes('Files')) e.preventDefault();
        }}
        onDrop={onDrop}
        onContextMenu={onContextMenu}
        data-placeholder="Почни да пишуваш… (десен клик за табела)"
      />
      </div>

      {menu && (
        <>
          <div className="menu-backdrop" onMouseDown={() => setMenu(null)} onContextMenu={(e) => { e.preventDefault(); setMenu(null); }} />
          <div className="context-menu" style={{ left: Math.min(menu.x, window.innerWidth - 260), top: Math.min(menu.y, window.innerHeight - 250) }}>
            {menu.selection ? (
              <>
                <button onMouseDown={noFocus} onClick={() => selectionOp('copy')}>
                  <Icon name="copy" size={15} /> Копирај <kbd>Ctrl+C</kbd>
                </button>
                <button onMouseDown={noFocus} onClick={() => selectionOp('cut')}>
                  <Icon name="scissors" size={15} /> Исечи <kbd>Ctrl+X</kbd>
                </button>
                <button className="danger" onMouseDown={noFocus} onClick={() => selectionOp('delete')}>
                  <Icon name="trash" size={15} /> Избриши <kbd>Del</kbd>
                </button>
              </>
            ) : (<>
            <div className="menu-table-form">
              <span className="menu-label"><Icon name="table" size={15} /> Табела</span>
              <input type="number" min="1" max="30" value={menu.rows}
                     onChange={(e) => setMenu({ ...menu, rows: e.target.value })} title="Редови" /> <span className="times">×</span>
              <input type="number" min="1" max="15" value={menu.cols}
                     onChange={(e) => setMenu({ ...menu, cols: e.target.value })} title="Колони" />
              <button onClick={() => {
                const rows = Math.max(1, Math.min(30, Number(menu.rows) || 1));
                const cols = Math.max(1, Math.min(15, Number(menu.cols) || 1));
                setMenu(null);
                insertHtml(tableHtml(rows, cols));
              }}>Вметни</button>
            </div>
            {menu.cell && (
              <>
                <button onClick={() => tableOp('row')}>Додај ред под</button>
                <button onClick={() => tableOp('col')}>Додај колона десно</button>
                <button onClick={() => tableOp('delRow')}>Избриши ред</button>
                <button onClick={() => tableOp('delCol')}>Избриши колона</button>
                <button className="danger" onClick={() => tableOp('delTable')}>Избриши табела</button>
              </>
            )}
            </>)}
          </div>
        </>
      )}
    </div>
  );
}
