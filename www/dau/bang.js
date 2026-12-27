// Đấu tay đôi, phần chữ và bảng: thẻ giới thiệu trước trận, thanh máu, giờ, dấu ngắm, đạn, con dấu kết quả.
import { t, phe } from '../lang.js';
import { ten } from '../explain.js';
import { so, nhan, quanTo, mat, dau, hinh } from '../manh.js';
import { FIGHTER, CHIEU, TIME } from './luat.js';
import { NGAM, NEM } from './canh.js';

const GUN = { lao: ['Lao', 'Javelins'], riu: ['Rìu ném', 'Throwing axes'], ngam: ['Nỏ ngắm', 'Scoped crossbow'], phao: ['Pháo tay', 'Hand cannon'], truong: ['Quyền trượng', 'Sceptre'] }, NOTE = { p: ['ném xa, trúng đau', 'long throw, hits hard'], n: ['chạy nhanh, nhảy cao', 'fast, jumps high'], b: ['bắn xa, chuột phải để ngắm', 'long range, right click to aim'], r: ['nhiều máu, đạn nổ', 'tough, shots explode'], q: ['bắn liên tiếp', 'rapid fire'] };
// Chiêu riêng: [tên], [làm được gì]
const MON = { khien: [['Giơ khiên', 'Shield'], ['đỡ mọi đòn từ phía trước', 'blocks everything in front']], luot: [['Lướt', 'Dash'], ['vụt đi để né hay áp sát', 'dart away or close in']], xuyen: [['Tên xuyên', 'Piercing bolt'], ['bắn xuyên qua quân chắn đường', 'shoots through pieces in the way']], huc: [['Húc', 'Charge'], ['lao tới, trúng thì hất văng', 'rush in and send them flying']], bien: [['Dịch chuyển', 'Blink'], ['biến ra cách đó vài bước', 'reappear a few steps away']] };
export const goiChieu = k => t(...MON[k][0]);
const own = (k, c, mine, nick) => mine ? t(`${ten(k)} của bạn`, `Your ${ten(k).toLowerCase()}`) : t(`${ten(k)} của ${nick}`, `${nick}'s ${ten(k).toLowerCase()}`);

/* ---------- Thẻ trước trận ---------- */
export function card({ att, def, mine, nick, chance, keys }) {   // att, def: {k, c}; mine: bên người chơi là 'att' hay 'def'
  const side = (p, isAtt) => { const f = FIGHTER[p.k], me = (mine === 'att') === isAtt; return `<div class="dau-si${me ? ' toi' : ''}"><span class="o">${quanTo(p.k, p.c)}</span><b>${own(p.k, p.c, me, nick)}</b><span class="mon">${hinh(f.weapon)}${t(...GUN[f.weapon])}</span><small>${t(...NOTE[p.k])}</small><span class="mon">${hinh(CHIEU[p.k].ten)}${goiChieu(CHIEU[p.k].ten)}</span></div>`; }, rieng = CHIEU[(mine === 'att' ? att : def).k].ten;
  const a = mine === 'att', nem = FIGHTER[(a ? att : def).k].weapon in NEM, phim = (k, x) => `<span><kbd>${k}</kbd>${x}</span>`;
  return `<div class="phu"><div class="tran-dau">${so(`<h2>${a ? t(`Muốn ăn ${ten(def.k)}? Đánh thắng đã!`, `Want that ${ten(def.k).toLowerCase()}? Win it!`) : t(`${nick} đòi ăn ${ten(def.k)}!`, `${nick} wants your ${ten(def.k).toLowerCase()}!`)}</h2><div class="hai-ben">${side(att, true)}<i class="vs">${t('đấu', 'vs')}</i>${side(def, false)}</div>
    <p class="giua">${a ? t(`Thua là mất ${ten(att.k)}.`, `Lose and your ${ten(att.k).toLowerCase()} is gone.`) : t(`Thắng thì ${nick} mất ${ten(att.k)}.`, `Win and ${nick} loses the ${ten(att.k).toLowerCase()}.`)}</p>
    <hr><p class="giua rieng"><kbd>E</kbd><b>${goiChieu(rieng)}</b>: ${t(...MON[rieng][1])}</p>
    ${keys ? `<div class="cac-phim">${phim('W A S D', t('chạy', 'move'))}${phim(t('Chuột', 'Mouse'), nem ? t('ngắm và ném', 'aim and throw') : t('ngắm và bắn', 'aim and shoot'))}${phim(t('Cách', 'Space'), t('nhảy', 'jump'))}${phim('R', nem ? t('lấy thêm', 'grab more') : t('nạp đạn', 'reload'))}${phim('Esc', t('dừng', 'pause'))}</div>` : ''}`, { cls: 'hop', tag: 'div', key: 'the', tabs: nhan('vao', t('Vào đấu', 'Fight'), { chinh: 1 }) + nhan('xucxac', t(`Gieo xúc xắc (${a ? chance : 100 - chance}% thắng)`, `Roll dice (${a ? chance : 100 - chance}% to win)`)) })}</div></div>`;
}
export const pauseCard = () => `<div class="phu"><div class="tran-dau">${so(`<h2>${t('Tạm dừng', 'Paused')}</h2><p class="giua">${t('Bấm Đấu tiếp để vào lại trận.', 'Press Resume to get back in.')}</p>`, { cls: 'hop', tag: 'div', key: 'dung', tabs: nhan('tiep', t('Đấu tiếp', 'Resume'), { chinh: 1 }) + nhan('thua', t('Chịu thua trận này', 'Give up this duel')) })}</div></div>`;

/* ---------- Bảng trong trận ---------- */
const ten2 = (dai, ngan) => `<b class="dai">${dai}</b><b class="ngan">${ngan}</b>`;   // màn hình dọc chỉ đủ chỗ cho tên quân
export class Hud {
  constructor(el, { duel, att, def, mine, nick, level }) {
    this.el = el; this.d = duel; this.old = {}; const a = mine === 'att', me = a ? att : def, foe = a ? def : att, w = duel.me.w, c = duel.me.c.ten;
    el.insertAdjacentHTML('beforeend', `<div class="hud"><div class="ong-kinh"></div><div class="vet-gio"></div><div class="chop"></div><div class="mau-do"></div><div class="dongho"><div class="than"><div class="ten">${ten2(own(me.k, me.c, true), ten(me.k))}<span class="mau"><i></i></span></div><div class="matso"><b class="gio">0:${TIME}</b><small>${t('Đấu tay đôi', 'Duel')}</small></div><div class="ten phai">${ten2(t(`${ten(foe.k)} ${phe(foe.c).toLowerCase()}`, `${phe(foe.c)} ${ten(foe.k).toLowerCase()}`), ten(foe.k))}<span class="mau dich"><i></i></span></div></div>${mat('toi', 'trai')}${mat(level, 'phai')}</div>
      <i class="ngamsung${w.zoom ? ' xa' : ''}"><s></s><s></s><s></s><s></s><u></u></i><i class="trung"></i><div class="the-dich">${ten(foe.k)}<i></i></div><i class="chi-huong"></i>
      <div class="dan ${duel.me.f.weapon}">${`<i>${duel.me.f.weapon in NEM ? hinh(duel.me.f.weapon) : ''}</i>`.repeat(w.mag)}</div><p class="manh-giay duoc-mat"><span class="tot">${t('Thắng', 'Win')}: ${a ? t(`ăn được ${ten(foe.k)}`, `take the ${ten(foe.k).toLowerCase()}`) : t(`giữ được ${ten(me.k)}`, `keep your ${ten(me.k).toLowerCase()}`)}</span><br><span class="xau">${t('Thua', 'Lose')}: ${t(`mất ${ten(me.k)}`, `lose your ${ten(me.k).toLowerCase()}`)}</span></p><div class="bao"></div><div class="chieu"><i class="hoi">${hinh(c)}</i><span><kbd>E</kbd>${goiChieu(c)}</span></div>
      <div class="cham"><button class="nut" data-cham="fire"><i>${hinh('dich')}</i></button><button class="nut" data-cham="jump"><i>${hinh('ve')}</i></button><button data-cham="chieu" aria-label="${goiChieu(c)}"><i class="hoi">${hinh(c)}</i></button></div></div>`);
    this.h = el.lastElementChild; const q = s => this.h.querySelector(s); Object.assign(this, { mau: [q('.mau i'), q('.mau.dich i')], gio: q('.gio'), tam: q('.ngamsung'), trung: q('.trung'), tag: q('.the-dich'), chi: q('.chi-huong'), dan: [...this.h.querySelectorAll('.dan i')], hop: q('.dan'), do: q('.mau-do'), bao: q('.bao'), hoi: [...this.h.querySelectorAll('.hoi')], gioLua: q('.vet-gio'), chop: q('.chop') });
  }
  set(k, v, f) { if (this.old[k] !== v) { this.old[k] = v; f(v); } }
  blood() { [this.d.me, this.d.foe].forEach((e, i) => this.set('hp' + i, Math.round(e.hp / e.max * 200) / 2, v => { this.mau[i].style.width = v + '%'; this.mau[i].classList.toggle('it', v < 34); })); }
  // at: vị trí đối thủ trên màn hình [x, y, thấy được, góc lệch], cross: chỗ vẽ dấu ngắm
  update(at, cross, zoom, touch) {
    const { me } = this.d, d = this.d; this.blood();
    this.set('gio', Math.max(0, Math.ceil(d.left)), v => { this.gio.textContent = '0:' + String(v).padStart(2, '0'); this.gio.classList.toggle('gap', v <= 5); });
    this.set('mag', me.load > 0 ? -1 : me.mag, v => { this.hop.classList.toggle('nap', v < 0); this.dan.forEach((o, i) => o.classList.toggle('het', v >= 0 && i >= v)); });
    const c = me.dang > 0 || me.sac ? 2 : me.hoi > 0 ? Math.floor((1 - Math.min(1, me.hoi / me.c.hoi)) * 50) / 50 : 1; this.set('hoi', c, v => this.hoi.forEach(o => { o.style.setProperty('--k', Math.min(1, v)); o.classList.toggle('dang', v === 2); o.classList.toggle('san', v === 1); }));
    this.dan[0] && this.set('sac', me.sac, v => this.hop.classList.toggle('sang', v)); this.tam.style.transform = this.trung.style.transform = `translate(${cross[0]}px,${cross[1]}px)`; this.set('zoom', zoom > NGAM, v => this.h.classList.toggle('ngam', v)); this.set('touch', touch, v => this.h.classList.toggle('co-cham', v));
    this.set('see', at[2], v => { this.tag.style.opacity = v ? 1 : 0; this.chi.style.opacity = v ? 0 : 1; }); if (at[2]) this.tag.style.transform = `translate(${at[0]}px,${at[1]}px) translate(-50%,-100%)`; else this.chi.style.transform = `rotate(${at[3]}rad) translateY(calc(var(--u)*-15))`;
  }
  flash(o, cls) { o.classList.remove(cls); void o.offsetWidth; o.classList.add(cls); }
  hit(e, x, y) { this.flash(this.trung, e.head ? 'dau-trung' : 'co'); this.trung.classList.toggle('do', !!e.head); this.number(e, x, y); }
  number(e, x, y) { const s = document.createElement('b'); s.className = 'so-mau' + (e.head ? ' dau-trung' : ''); s.textContent = '−' + Math.round(e.n); s.style.left = x + (Math.random() - .5) * 30 + 'px'; s.style.top = y + 'px'; this.h.append(s); setTimeout(() => s.remove(), 750); }
  // Chữ nhỏ bay lên tại một chỗ trên màn hình: tên chiêu của đối thủ, hay báo đòn bị khiên đỡ
  chu(x, y, s) { const o = document.createElement('b'); o.className = 'so-mau loi'; o.textContent = s; o.style.left = x + 'px'; o.style.top = y + 'px'; this.h.append(o); setTimeout(() => o.remove(), 900); }
  vut() { this.flash(this.gioLua, 'co'); } loe() { this.flash(this.chop, 'co'); }
  hurt(n) { this.do.style.setProperty('--k', Math.min(1, .35 + n / 70)); this.flash(this.do, 'co'); }
  say(html) { this.bao.innerHTML = html ? `<span class="moi-dong">${html}</span>` : ''; }
  ready() { this.h.classList.add('vao'); this.say(dau(t('Sẵn sàng', 'Get ready'), 'tam')); } go() { this.say(dau(t('Đánh!', 'Fight!'), 'khoan')); setTimeout(() => this.say(''), 650); }
  end(mine, isAtt, me, foe) { this.blood(); this.h.classList.add('xong'); this.say(dau(mine ? isAtt ? t(`Ăn được ${ten(foe)}`, `${ten(foe)} taken`) : t(`Giữ được ${ten(me)}`, `${ten(me)} saved`) : t(`Mất ${ten(me)}`, `${ten(me)} lost`), mine ? 'dung' : 'khoan')); }
}
