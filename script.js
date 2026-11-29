/* UML Structural Diagrams Learning Platform – script.js
   - Tabs, expandable panels, zoomable diagram viewers
   - Class diagrams: Mermaid.js
   - Deployment & Object diagrams: hand-built SVG (standard UML notation)  */
(function () {
  'use strict';

  /* ================================================================
     1. Mermaid sources (class diagrams)
     ================================================================ */
  const SRC = {
    univ: `classDiagram
direction LR
class Person {
  <<abstract>>
  -String name
  #String email
  +getInfo() String
}
class Student {
  -int studentId
  -double cgpa
  +enroll(Course c) void
}
class Teacher {
  -String employeeId
  +teach(Course c) void
}
class Department {
  -String deptName
  +addCourse(Course c) void
}
class University {
  -String uniName
  +getDepartments() List
}
class Course {
  -String code
  -int credits
  +getSyllabus() String
}
class ResultPrinter {
  +print(Student s) void
}
Person <|-- Student
Person <|-- Teacher
University "1" *-- "1..*" Department : composition
Department "1" o-- "0..*" Teacher : aggregation
Student "0..*" --> "1..*" Course : enrolls in
Teacher "1" --> "0..*" Course : teaches
ResultPrinter ..> Student : uses`,

    books: `classDiagram
direction LR
class Customer {
  -int customerId
  -String name
  -String email
  +placeOrder() Order
  +viewOrders() List
}
class Order {
  -int orderId
  -Date orderDate
  -String status
  +addItem(Book b, int qty) void
  +calculateTotal() double
}
class OrderItem {
  -int quantity
  -double unitPrice
  +getSubtotal() double
}
class Book {
  -String isbn
  -String title
  -String author
  -double price
  +getDetails() String
  +isAvailable() boolean
}
class Payment {
  <<abstract>>
  #double amount
  #Date paidOn
  +processPayment() boolean
}
class CardPayment {
  -String cardNumber
  -String cardHolder
  +processPayment() boolean
}
class WalletPayment {
  -String walletId
  +processPayment() boolean
}
Customer "1" --> "0..*" Order : places
Order "1" *-- "1..*" OrderItem : contains
OrderItem "0..*" --> "1" Book : refers to
Order "1" --> "0..1" Payment : paid by
Payment <|-- CardPayment
Payment <|-- WalletPayment`
  };

  /* ================================================================
     2. SVG helpers
     ================================================================ */
  const C = { stroke: '#1e3a8a', fill: '#eff6ff', top: '#dbeafe', side: '#bfdbfe', text: '#0f172a', accent: '#2563eb', muted: '#475569' };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function T(x, y, s, o) {
    o = o || {};
    return `<text x="${x}" y="${y}" text-anchor="${o.a || 'middle'}" font-size="${o.size || 13}" font-weight="${o.w || 400}" fill="${o.fill || C.text}"${o.i ? ' font-style="italic"' : ''}${o.u ? ' text-decoration="underline"' : ''}>${esc(s)}</text>`;
  }

  function svgWrap(w, h, label, body) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
<defs>
  <marker id="open-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse">
    <path d="M1 1 L9 5 L1 9" fill="none" stroke="${C.stroke}" stroke-width="1.6"/>
  </marker>
  <marker id="hollow-tri" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="12" markerHeight="12" orient="auto">
    <path d="M1 1 L11 6 L1 11 Z" fill="#fff" stroke="${C.stroke}" stroke-width="1.4"/>
  </marker>
</defs>
<rect width="${w}" height="${h}" fill="#fff"/>
${body}
</svg>`;
  }

  /* --- Deployment-diagram shapes --- */
  function node3d(x, y, w, h, stereo, name, o) {
    o = o || {};
    const d = o.d || 12, ty = o.ty || 22, fill = o.fill || C.fill;
    return `<g>
<polygon points="${x},${y} ${x + d},${y - d} ${x + w + d},${y - d} ${x + w},${y}" fill="${C.top}" stroke="${C.stroke}" stroke-width="1.6"/>
<polygon points="${x + w},${y} ${x + w + d},${y - d} ${x + w + d},${y + h - d} ${x + w},${y + h}" fill="${C.side}" stroke="${C.stroke}" stroke-width="1.6"/>
<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${C.stroke}" stroke-width="1.8"/>
${T(x + w / 2, y + ty, stereo, { size: 12, i: true, fill: C.muted })}
${T(x + w / 2, y + ty + 18, name, { w: 700, size: 14 })}
</g>`;
  }

  function artifact(x, y, w, h, name, sub) {
    const ix = x + w - 24, iy = y + 7;
    return `<g>
<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="${C.stroke}" stroke-width="1.5"/>
<path d="M${ix} ${iy} h10 l5 5 v13 h-15 z" fill="#fff" stroke="${C.stroke}" stroke-width="1.2"/>
<path d="M${ix + 10} ${iy} v5 h5" fill="none" stroke="${C.stroke}" stroke-width="1.2"/>
${T(x + w / 2, y + 22, '«artifact»', { size: 11, i: true, fill: C.muted })}
${T(x + w / 2, y + 41, name, { w: 700, size: 13 })}
${sub ? T(x + w / 2, y + 58, sub, { size: 11, fill: C.muted }) : ''}
</g>`;
  }

  function path(x1, y1, x2, y2, label, o) {
    o = o || {};
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    let s = `<g><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.stroke}" stroke-width="2"${o.dash ? ' stroke-dasharray="7 5"' : ''}${o.arrow ? ' marker-end="url(#open-arrow)"' : ''}/>`;
    if (label) {
      const lw = label.length * 7.2 + 12;
      s += `<rect x="${mx - lw / 2}" y="${my - 11}" width="${lw}" height="22" rx="4" fill="#fff"/>` +
           T(mx, my + 4, label, { size: 13, i: true, w: 600 });
    }
    if (o.sub) s += T(mx, my + 26, o.sub, { size: 11, fill: C.muted });
    return s + '</g>';
  }

  function badge(cx, cy, n) {
    return `<g><circle cx="${cx}" cy="${cy}" r="12" fill="${C.accent}" stroke="#fff" stroke-width="2"/>${T(cx, cy + 4.5, n, { size: 13, w: 700, fill: '#fff' })}</g>`;
  }

  /* --- Object-diagram shapes --- */
  const OBJ_HEAD = 32, OBJ_ROW = 22;
  const objHeight = n => OBJ_HEAD + n * OBJ_ROW + 10;

  function objBox(x, y, w, name, cls, slots) {
    const h = objHeight(slots.length);
    let s = `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.fill}" stroke="${C.stroke}" stroke-width="1.8"/>
<rect x="${x}" y="${y}" width="${w}" height="${OBJ_HEAD}" fill="${C.top}" stroke="${C.stroke}" stroke-width="1.8"/>
${T(x + w / 2, y + 21, name + ' : ' + cls, { w: 700, size: 14, u: true })}`;
    slots.forEach((sl, i) => {
      const ty = y + OBJ_HEAD + 17 + i * OBJ_ROW;
      s += `<text x="${x + 12}" y="${ty}" font-size="13" fill="${C.text}">${esc(sl[0])}<tspan> = </tspan><tspan fill="${C.accent}" font-weight="600"${sl[2] ? ` id="${sl[2]}"` : ''}>${esc(sl[1])}</tspan></text>`;
    });
    return s + '</g>';
  }

  function classBox(x, y, w, name, attrs, ops) {
    const nameH = 32, aH = attrs.length * 20 + 12, oH = ops.length * 20 + 12, h = nameH + aH + oH;
    let s = `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C.fill}" stroke="${C.stroke}" stroke-width="1.8"/>
<rect x="${x}" y="${y}" width="${w}" height="${nameH}" fill="${C.top}" stroke="${C.stroke}" stroke-width="1.8"/>
${T(x + w / 2, y + 21, name, { w: 700, size: 14 })}
<line x1="${x}" y1="${y + nameH + aH}" x2="${x + w}" y2="${y + nameH + aH}" stroke="${C.stroke}" stroke-width="1.8"/>`;
    attrs.forEach((a, i) => { s += T(x + 12, y + nameH + 20 + i * 20, a, { a: 'start', size: 13 }); });
    ops.forEach((a, i) => { s += T(x + 12, y + nameH + aH + 20 + i * 20, a, { a: 'start', size: 13 }); });
    return { svg: s + '</g>', h: h };
  }

  /* ================================================================
     3. Diagrams
     ================================================================ */
  function deploymentGeneric() {
    let s = '';
    // Client device
    s += node3d(30, 90, 240, 230, '«device»', 'Client Device');
    s += node3d(45, 148, 210, 156, '«execution environment»', 'Web Browser', { d: 8, fill: '#fff', ty: 20 });
    s += artifact(60, 205, 180, 80, 'web-ui.js', 'Front-end code');
    // Application server
    s += node3d(380, 90, 270, 230, '«device»', 'Application Server');
    s += node3d(395, 148, 240, 156, '«execution environment»', 'Apache Tomcat 10', { d: 8, fill: '#fff', ty: 20 });
    s += artifact(415, 205, 200, 80, 'shop.war', 'Online shop web application');
    // Database server
    s += node3d(760, 90, 220, 230, '«device»', 'Database Server');
    s += node3d(775, 148, 190, 156, '«execution environment»', 'MySQL 8 DBMS', { d: 8, fill: '#fff', ty: 20 });
    s += T(870, 240, '(hosts the database)', { size: 12, i: true, fill: C.muted });
    s += artifact(785, 385, 170, 62, 'shop_schema.sql', '');
    s += path(870, 385, 870, 322, '«deploy»', { dash: true, arrow: true });
    // Communication paths
    s += path(276, 205, 380, 205, 'HTTPS');
    s += path(656, 205, 760, 205, 'JDBC');
    return svgWrap(1000, 470, 'UML deployment diagram of a three-tier web system', s);
  }

  function deploymentFood() {
    let s = '';
    // Smartphone
    s += node3d(30, 90, 230, 250, '«device»', 'Customer Smartphone');
    s += node3d(45, 148, 200, 176, '«execution environment»', 'Mobile OS (Android / iOS)', { d: 8, fill: '#fff', ty: 20 });
    s += artifact(60, 225, 170, 80, 'FoodDeliveryApp.apk', 'Customer mobile app');
    // Cloud server
    s += node3d(380, 90, 360, 250, '«node»', 'Cloud Application Server');
    s += node3d(395, 148, 330, 176, '«execution environment»', 'Docker Container', { d: 8, fill: '#fff', ty: 20 });
    s += artifact(415, 225, 290, 80, 'order-service.jar', 'Order Management Service');
    // DB server
    s += node3d(860, 90, 210, 250, '«device»', 'Database Server');
    s += node3d(875, 148, 180, 176, '«execution environment»', 'PostgreSQL 15', { d: 8, fill: '#fff', ty: 20 });
    s += artifact(890, 225, 150, 80, 'food_delivery_db', 'order tables');
    // Paths
    s += path(266, 215, 380, 215, '«HTTPS»', { sub: 'REST / JSON' });
    s += path(746, 215, 860, 215, '«JDBC»', { sub: 'SQL INSERT' });
    // Step badges
    s += badge(323, 178, '1');
    s += badge(323, 262, '4');
    s += badge(409, 225, '2');
    s += badge(803, 178, '3');
    return svgWrap(1100, 380, 'UML deployment diagram of an online food delivery system', s);
  }

  function objectGeneric() {
    let s = '';
    const drSumi = objBox(350, 20, 220, 'drSumi', 'Teacher', [['name', '"Dr. Sumi Akter"'], ['employeeId', '"T-17"'], ['dept', '"ICT"']]);
    const ict = objBox(350, 210, 220, 'ict301', 'Course', [['code', '"ICT-301"'], ['title', '"Software Engineering"'], ['credits', '3']]);
    const rafi = objBox(20, 210, 220, 'rafi', 'Student', [['name', '"Rafi Ahmed"'], ['studentId', '2101'], ['cgpa', '3.65']]);
    const nus = objBox(680, 210, 220, 'nusrat', 'Student', [['name', '"Nusrat Jahan"'], ['studentId', '2107'], ['cgpa', '3.82']]);
    s += path(460, 128, 460, 210, 'teaches');
    s += path(240, 264, 350, 264, 'enrolledIn');
    s += path(680, 264, 570, 264, 'enrolledIn');
    s += drSumi + ict + rafi + nus;
    return svgWrap(920, 340, 'UML object diagram of a course enrollment snapshot', s);
  }

  function objectBank() {
    let s = '';
    s += path(260, 169, 370, 169, 'owns');
    s += path(620, 150, 740, 74, 'records');
    s += path(620, 190, 740, 284, 'records');
    s += objBox(20, 126, 240, 'customer1', 'Customer', [['name', '"Nadia Rahman"'], ['customerId', '"CUST-104"']]);
    s += objBox(370, 115, 250, 'checkingAcct', 'BankAccount', [['accountNumber', '"CHK-8821"'], ['balance', '420.00', 'bal-val'], ['currency', '"BDT"']]);
    s += objBox(740, 20, 200, 'tx1', 'Transaction', [['txId', '"TX-501"'], ['amount', '+500.00'], ['type', '"Deposit"']]);
    s += objBox(740, 230, 200, 'tx2', 'Transaction', [['txId', '"TX-502"'], ['amount', '-80.00'], ['type', '"Grocery"']]);
    return svgWrap(960, 360, 'UML object diagram of a bank account and its transactions', s);
  }

  function classVsObject() {
    let s = '';
    const cb = classBox(20, 20, 300, 'Student',
      ['- name : String', '- studentId : int', '- cgpa : double'],
      ['+ enroll(c : Course) : void']);
    s += cb.svg;
    s += objBox(500, 32, 300, 'rafi', 'Student', [['name', '"Rafi Ahmed"'], ['studentId', '2101'], ['cgpa', '3.65']]);
    s += path(500, 86, 322, 86, '«instanceOf»', { dash: true, arrow: true });
    s += T(170, cb.h + 40, 'Class: the blueprint (types)', { size: 13, w: 600, fill: C.accent });
    s += T(650, 170, 'Object: one instance (values)', { size: 13, w: 600, fill: C.accent });
    return svgWrap(820, cb.h + 56, 'A class box beside one of its object instances', s);
  }

  /* Relationship symbols for the class-diagram notation table */
  function relSym(type) {
    const L = 'stroke="' + C.stroke + '" stroke-width="2"';
    let b = '';
    if (type === 'assoc') b = `<line x1="4" y1="13" x2="112" y2="13" ${L}/><path d="M102 7 L112 13 L102 19" fill="none" ${L}/>`;
    if (type === 'agg') b = `<polygon points="4,13 16,6 28,13 16,20" fill="#fff" ${L}/><line x1="28" y1="13" x2="114" y2="13" ${L}/>`;
    if (type === 'comp') b = `<polygon points="4,13 16,6 28,13 16,20" fill="${C.stroke}" ${L}/><line x1="28" y1="13" x2="114" y2="13" ${L}/>`;
    if (type === 'inh') b = `<line x1="4" y1="13" x2="98" y2="13" ${L}/><polygon points="116,13 98,4 98,22" fill="#fff" ${L}/>`;
    if (type === 'dep') b = `<line x1="4" y1="13" x2="112" y2="13" ${L} stroke-dasharray="6 4"/><path d="M102 7 L112 13 L102 19" fill="none" ${L}/>`;
    return `<svg viewBox="0 0 120 26" role="img" aria-label="${type} notation">${b}</svg>`;
  }

  /* ================================================================
     4. Build static content
     ================================================================ */
  function inject(id, html) { const el = document.getElementById(id); if (el) el.innerHTML = html; }

  inject('svg-deploy-generic', deploymentGeneric());
  inject('svg-deploy-food', deploymentFood());
  inject('svg-object-generic', objectGeneric());
  inject('svg-object-bank', objectBank());
  inject('svg-class-vs-object', classVsObject());
  document.querySelectorAll('[data-sym]').forEach(el => { el.innerHTML = relSym(el.dataset.sym); });

  /* ================================================================
     5. Mermaid rendering (only when the diagram is visible)
     ================================================================ */
  document.querySelectorAll('.mermaid[data-src-id]').forEach(el => {
    el.textContent = SRC[el.dataset.srcId];
    el.dataset.src = SRC[el.dataset.srcId];
  });

  let mermaidReady = false;
  function initMermaid() {
    if (mermaidReady || !window.mermaid) return !!window.mermaid;
    window.mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'loose',
      theme: 'base',
      themeVariables: {
        primaryColor: '#eff6ff', primaryBorderColor: '#1e3a8a', primaryTextColor: '#0f172a',
        secondaryColor: '#dbeafe', tertiaryColor: '#ffffff', lineColor: '#1e3a8a',
        fontFamily: '"Segoe UI", system-ui, Arial, sans-serif', fontSize: '15px'
      },
      class: { useMaxWidth: true },
      flowchart: { nodeSpacing: 90, rankSpacing: 190, padding: 12 }
    });
    mermaidReady = true;
    return true;
  }

  async function renderVisible() {
    const pending = [...document.querySelectorAll('.mermaid:not([data-processed]):not([data-failed])')]
      .filter(n => n.offsetParent !== null);
    if (!pending.length) return;
    if (!initMermaid()) {
      pending.forEach(n => {
        n.dataset.failed = '1';
        n.innerHTML = '<p>Mermaid.js could not be loaded (internet needed the first time). The diagram source is available with the <code>&lt;/&gt;</code> button.</p>';
      });
      return;
    }
    try {
      await window.mermaid.run({ nodes: pending });
      // Bring multiplicity labels in front of the class boxes so they are never hidden.
      pending.forEach(n => {
        const svg = n.querySelector('svg');
        const root = svg && (svg.querySelector(':scope > g') || svg);
        if (root) {
          const top = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          top.setAttribute('class', 'terminals-top');
          root.appendChild(top);
          // keep each label's absolute position when moving it out of its layer
          n.querySelectorAll('.edgeTerminals').forEach(g => {
            const ctm = g.getCTM(), rootCtm = top.getCTM();
            if (ctm && rootCtm) {
              const m = rootCtm.inverse().multiply(ctm);
              g.setAttribute('transform', `matrix(${m.a},${m.b},${m.c},${m.d},${m.e},${m.f})`);
            }
            top.appendChild(g);
          });
        }
        n.querySelectorAll('.edgeTerminals text, .edgeTerminals span, .edgeTerminals div').forEach(t => {
          t.style.fontWeight = '700';
        });
      });
    } catch (err) {
      console.error('Mermaid error', err);
      pending.forEach(n => { n.dataset.failed = '1'; });
    }
  }

  /* ================================================================
     6. Tabs
     ================================================================ */
  const tabs = [...document.querySelectorAll('.tab')];
  const panels = [...document.querySelectorAll('.tab-panel')];

  function showTab(name, updateHash) {
    if (!document.getElementById('tab-' + name)) name = 'class';
    tabs.forEach(t => {
      const on = t.dataset.tab === name;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    panels.forEach(p => {
      const on = p.id === 'tab-' + name;
      p.hidden = !on;
      p.classList.toggle('active', on);
    });
    if (updateHash) history.replaceState(null, '', '#' + name);
    renderVisible();
  }

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => showTab(t.dataset.tab, true));
    t.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      n.focus(); showTab(n.dataset.tab, true);
    });
  });

  /* expand / collapse all */
  document.querySelectorAll('[data-expand]').forEach(btn => {
    btn.addEventListener('click', () => {
      const open = btn.dataset.expand === 'all';
      btn.closest('.tab-panel').querySelectorAll('details.panel').forEach(d => { d.open = open; });
      renderVisible();
    });
  });
  document.addEventListener('toggle', () => renderVisible(), true);

  /* ================================================================
     7. Zoomable viewers
     ================================================================ */
  document.querySelectorAll('.viewer').forEach(v => {
    const target = v.querySelector('.zoom-target');
    const scroll = v.querySelector('.viewer-scroll');
    const resetBtn = v.querySelector('[data-zoom="reset"]');
    let z = 1;
    function apply(next) {
      z = Math.min(3, Math.max(0.5, Math.round(next * 100) / 100));
      target.style.setProperty('--z', z);
      if (resetBtn) resetBtn.textContent = Math.round(z * 100) + '%';
    }
    v.querySelectorAll('[data-zoom]').forEach(b => {
      b.addEventListener('click', () => {
        const a = b.dataset.zoom;
        apply(a === 'in' ? z + 0.25 : a === 'out' ? z - 0.25 : 1);
      });
    });
    scroll.addEventListener('wheel', e => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      apply(z + (e.deltaY < 0 ? 0.1 : -0.1));
    }, { passive: false });

    const fs = v.querySelector('[data-fs]');
    if (fs) fs.addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (v.requestFullscreen) v.requestFullscreen();
    });

    const srcBtn = v.querySelector('[data-src]');
    const srcView = v.querySelector('.src-view');
    if (srcBtn && srcView) {
      const m = v.querySelector('.mermaid');
      srcView.textContent = m ? m.dataset.src : '';
      srcBtn.addEventListener('click', () => { srcView.hidden = !srcView.hidden; });
    }
  });

  /* ================================================================
     8. Bank balance stepper
     ================================================================ */
  const steps = [
    { bal: '0.00',   text: 'Step 0 – account opened: balance = 0.00 BDT' },
    { bal: '500.00', text: 'Step 1 – tx1 (+500.00 Deposit): 0.00 + 500.00 = 500.00 BDT' },
    { bal: '420.00', text: 'Step 2 – tx2 (-80.00 Grocery): 500.00 - 80.00 = 420.00 BDT' }
  ];
  let stepIdx = 2;
  function renderStep() {
    const bal = document.getElementById('bal-val');
    const txt = document.getElementById('step-text');
    if (bal) bal.textContent = steps[stepIdx].bal;
    if (txt) txt.textContent = steps[stepIdx].text;
  }
  document.querySelectorAll('[data-step]').forEach(b => {
    b.addEventListener('click', () => {
      stepIdx = Math.min(steps.length - 1, Math.max(0, stepIdx + (b.dataset.step === 'next' ? 1 : -1)));
      renderStep();
    });
  });
  renderStep();

  /* ================================================================
     9. Start
     ================================================================ */
  const initial = (location.hash || '#class').slice(1);
  showTab(initial, false);
  window.addEventListener('load', renderVisible);
  window.addEventListener('hashchange', () => showTab(location.hash.slice(1), false));
})();
