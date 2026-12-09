import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Check, Download, ImagePlus, Move, RotateCcw, Sparkles, Star, TreePine, X } from 'lucide-react';

const STORAGE_KEY = 'evergreen-christmas-promax-v3';
const ORNAMENTS = [
  { id: 'star', label: 'Ngôi sao', symbol: '⭐' },
  { id: 'snow', label: 'Bông tuyết', symbol: '❄️' },
  { id: 'ball', label: 'Trái châu', symbol: '🔴' },
  { id: 'heart', label: 'Trái tim', symbol: '❤️' },
  { id: 'gift', label: 'Hộp quà', symbol: '🎁' },
  { id: 'bell', label: 'Chuông', symbol: '🔔' },
];
const DEFAULTS = { name: '', background: '', x: 50, y: 48, scale: 1, decorations: [], showSnow: true };
function readSaved() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') }; }
  catch { return DEFAULTS; }
}
function makeRows(name) {
  const chars = Array.from(name.trim().replace(/\s+/g, ' '));
  return chars.map((_, index) => chars.slice(0, index + 1).join(''));
}
function Snow() {
  const flakes = useMemo(() => Array.from({ length: 65 }, (_, i) => ({ left: `${(i * 43 + 7) % 100}%`, delay: `-${(i * 13) % 18}s`, duration: `${8 + i % 10}s`, size: `${2 + i % 4}px` })), []);
  return <div className="snow-layer">{flakes.map((flake, i) => <i key={i} style={{ left: flake.left, animationDelay: flake.delay, animationDuration: flake.duration, width: flake.size, height: flake.size }} />)}</div>;
}

export default function App() {
  const initial = useMemo(readSaved, []);
  const [name, setName] = useState(initial.name);
  const [draft, setDraft] = useState(initial.name);
  const [background, setBackground] = useState(initial.background);
  const [treePos, setTreePos] = useState({ x: initial.x, y: initial.y });
  const [treeScale, setTreeScale] = useState(initial.scale || 1);
  const [decorations, setDecorations] = useState(initial.decorations || []);
  const [showSnow, setShowSnow] = useState(initial.showSnow !== false);
  const [status, setStatus] = useState('');
  const [dragging, setDragging] = useState(false);
  const [activeTab, setActiveTab] = useState('decor');
  const fileRef = useRef(null);
  const artRef = useRef(null);
  const dragRef = useRef(null);
  const rows = useMemo(() => makeRows(name), [name]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ name, background, x: treePos.x, y: treePos.y, scale: treeScale, decorations, showSnow })); }
    catch { setStatus('Không đủ dung lượng lưu ảnh. Hãy chọn ảnh nhỏ hơn 4MB.'); }
  }, [name, background, treePos, treeScale, decorations, showSnow]);

  function chooseImage(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { setStatus('Vui lòng chọn tệp hình ảnh.'); return; }
    if (file.size > 4 * 1024 * 1024) { setStatus('Ảnh nền tối đa 4MB.'); event.target.value = ''; return; }
    const reader = new FileReader();
    reader.onload = () => { setBackground(String(reader.result)); setStatus('Đã cập nhật ảnh nền!'); };
    reader.readAsDataURL(file);
  }
  function createTree(event) {
    event.preventDefault();
    const value = draft.trim().replace(/\s+/g, ' ');
    if (!value) { setStatus('Bạn hãy nhập tên trước nhé.'); return; }
    if (Array.from(value).length > 22) { setStatus('Tên tối đa 22 ký tự để cây thông hiển thị đẹp.'); return; }
    setName(value); setStatus('Cây thông đã sẵn sàng! Bạn có thể kéo để di chuyển.');
  }
  function addDecoration(item) {
    setDecorations(current => [...current, { ...item, key: `${Date.now()}-${Math.random()}`, x: 25 + Math.random() * 50, y: 28 + Math.random() * 48, size: 22 + Math.round(Math.random() * 10) }]);
  }
  function updateDecoration(key, patch) { setDecorations(items => items.map(item => item.key === key ? { ...item, ...patch } : item)); }
  function removeDecoration(key) { setDecorations(items => items.filter(item => item.key !== key)); }
  function pointerDown(event) {
    if (event.target.closest('.ornament')) return;
    event.preventDefault();
    const rect = artRef.current.getBoundingClientRect();
    dragRef.current = { dx: event.clientX - (rect.left + rect.width * treePos.x / 100), dy: event.clientY - (rect.top + rect.height * treePos.y / 100) };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDragging(true);
  }
  function pointerMove(event) {
    if (!dragging || !dragRef.current || !artRef.current) return;
    const rect = artRef.current.getBoundingClientRect();
    const x = ((event.clientX - dragRef.current.dx - rect.left) / rect.width) * 100;
    const y = ((event.clientY - dragRef.current.dy - rect.top) / rect.height) * 100;
    setTreePos({ x: Math.max(12, Math.min(88, x)), y: Math.max(15, Math.min(82, y)) });
  }
  function pointerUp() { setDragging(false); dragRef.current = null; }
  function resetPosition() { setTreePos({ x: 50, y: 48 }); setTreeScale(1); setStatus('Đã đưa cây thông về vị trí và kích thước ban đầu.'); }
  function resetAll() {
    if (!window.confirm('Bạn muốn xóa tên, ảnh nền và toàn bộ trang trí?')) return;
    setName(''); setDraft(''); setBackground(''); setTreePos({ x: 50, y: 48 }); setTreeScale(1); setDecorations([]); setShowSnow(true);
    localStorage.removeItem(STORAGE_KEY); if (fileRef.current) fileRef.current.value = ''; setStatus('Đã làm mới khung hình.');
  }
  async function exportImage() {
    if (!name) { setStatus('Hãy nhập tên và tạo cây thông trước nhé.'); return; }
    try {
      const { default: html2canvas } = await import('html2canvas');
      const canvas = await html2canvas(artRef.current, { scale: 2, useCORS: true, backgroundColor: '#0b1e36' });
      const link = document.createElement('a'); link.download = 'evergreen-christmas-tree.png'; link.href = canvas.toDataURL('image/png'); link.click();
      setStatus('Đã tải cây thông PNG về máy!');
    } catch { setStatus('Chưa xuất được ảnh. Bạn hãy thử lại nhé.'); }
  }

  return <main className="page">
    <header className="topbar"><a className="brand"><span className="brand-mark"><TreePine size={19}/></span>evergreen<span className="gold">.</span></a><div className="top-note"><i/> PERSONAL CHRISTMAS CANVAS</div><button className="reset" onClick={resetAll}><RotateCcw size={14}/> Làm mới</button></header>
    <section className="hero">
      <div className="intro">
        <div className="eyebrow"><Sparkles size={14}/> CREATE YOUR OWN CHRISTMAS</div>
        <h1>Your name.<br/><em>Your Christmas.</em></h1>
        <p className="lead">Chọn khung cảnh yêu thích, nhập tên và tự tay sắp xếp cây thông cùng những món trang trí nhỏ xinh.</p>
        <div className="steps"><div><span>01</span>Chọn ảnh nền</div><div><span>02</span>Nhập tên</div><div><span>03</span>Tự trang trí</div></div>
        <form className="editor" onSubmit={createTree}>
          <label htmlFor="tree-name">Tên sẽ tạo thành cây thông</label>
          <div className="input-wrap"><input id="tree-name" value={draft} onChange={e => setDraft(e.target.value)} placeholder="Ví dụ: Anh Khoa" maxLength={22}/><small>{Array.from(draft).length}/22</small></div>
          <div className="actions"><input ref={fileRef} type="file" accept="image/*" onChange={chooseImage}/><button type="button" className="upload" onClick={() => fileRef.current?.click()}><ImagePlus size={17}/>{background ? 'Đổi ảnh nền' : 'Tải ảnh nền'}</button><button className="make"><Sparkles size={17}/>Tạo cây thông</button></div>
          {background && <div className="chosen"><Check size={14}/> Đã chọn ảnh nền riêng</div>}
          {status && <div className="status">{status}</div>}
        </form>
        <section className="customizer">
          <div className="custom-tabs"><button className={activeTab === 'decor' ? 'selected' : ''} onClick={() => setActiveTab('decor')}>Họa tiết</button><button className={activeTab === 'position' ? 'selected' : ''} onClick={() => setActiveTab('position')}>Vị trí cây</button></div>
          {activeTab === 'decor' ? <div className="decor-panel"><p>Chọn họa tiết muốn thêm vào khung hình</p><div className="decor-options">{ORNAMENTS.map(item => <button key={item.id} onClick={() => addDecoration(item)}><span>{item.symbol}</span>{item.label}</button>)}</div><div className="snow-toggle"><label><input type="checkbox" checked={showSnow} onChange={e => setShowSnow(e.target.checked)}/> Hiệu ứng tuyết rơi</label><span>{decorations.length} họa tiết</span></div>{decorations.length > 0 && <button className="clear-decor" onClick={() => setDecorations([])}>Xóa tất cả họa tiết</button>}</div> : <div className="position-panel"><p><Move size={14}/> Giữ chuột hoặc chạm vào cây thông rồi kéo đến vị trí bạn muốn.</p><div className="scale-control"><div><label htmlFor="tree-scale">Kích thước cây thông</label><strong>{Math.round(treeScale * 100)}%</strong></div><input id="tree-scale" type="range" min="0.55" max="1.6" step="0.05" value={treeScale} onChange={event => setTreeScale(Number(event.target.value))}/><div className="scale-labels"><span>Nhỏ hơn</span><span>Lớn hơn</span></div></div><button className="reset-position" onClick={resetPosition}><RotateCcw size={14}/> Đưa về giữa</button></div>}
        </section>
        <div className="privacy">✦ Ảnh và tên được lưu trên trình duyệt của thiết bị này.</div>
      </div>
      <div className="preview">
        <div className="preview-head"><span>LIVE PREVIEW</span><b>YOUR CANVAS ✦</b></div>
        <div className="art" ref={artRef} style={background ? { backgroundImage: `linear-gradient(180deg,#06152b18,#06152b35),url("${background}")` } : undefined}>
          {!background && <div className="scene"><div className="moon"/><div className="hills hill-one"/><div className="hills hill-two"/><div className="houses"><i/><i/><i/><i/></div></div>}
          <div className="vignette"/>{showSnow && <Snow/>}
          <div className={`tree-movable ${dragging ? 'dragging' : ''}`} style={{ left: `${treePos.x}%`, top: `${treePos.y}%`, transform: `translate(-50%, -50%) scale(${treeScale})` }} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp}>
            <div className="tree-star"><Star size={34} fill="#ffe29a" stroke="#ffe29a"/></div>
            {rows.length ? <div className="name-tree">{rows.map((row, index) => <div key={`${index}-${row}`} style={{ animationDelay: `${index * 75}ms` }}>{row}</div>)}</div> : <div className="placeholder"><TreePine size={58}/><span>Tên của bạn<br/>sẽ thành cây thông</span></div>}
            <div className="tree-base">✧</div>
          </div>
          {decorations.map(item => <button key={item.key} className="ornament" title="Nhấn để xóa họa tiết" onClick={() => removeDecoration(item.key)} style={{ left: `${item.x}%`, top: `${item.y}%`, fontSize: `${item.size}px` }}>{item.symbol}<span><X size={10}/></span></button>)}
          <div className="drag-hint"><Move size={12}/> Kéo cây thông để di chuyển</div>
        </div>
        <div className="preview-bottom"><div><i/><b>Personal preview</b><small>Chạm vào họa tiết để xóa · Kéo cây để di chuyển</small></div><button onClick={exportImage}><Download size={16}/> Tải ảnh PNG</button></div>
      </div>
    </section>
    <footer><span>EVERGREEN © 2026</span><span>YOUR CHRISTMAS, YOUR WAY ✦</span></footer>
  </main>;
}
