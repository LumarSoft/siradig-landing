/* Page behaviour: calculator, the 170-box comparison, reveal-on-scroll and the waitlist form. */
(function () {
  'use strict';

  var Calc = window.BorradorCalc;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };

  var pesos = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 });
  function money(n) { return '$' + pesos.format(Math.round(n)); }
  function digits(text) { return Number(String(text).replace(/\D/g, '')) || 0; }

  /* ── Sticky nav border ── */
  var nav = document.querySelector('.nav');
  function onScroll() { nav.classList.toggle('is-stuck', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ── Reveal on scroll (runs once per element) ── */
  var animated = document.querySelectorAll('[data-animate]');
  if (reducedMotion || !('IntersectionObserver' in window)) {
    animated.forEach(function (el) { el.classList.add('in-view'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in-view');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.35 });
    animated.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ── Calculator ── */
  // Months counted per expense when turning a monthly figure into a yearly one.
  var MONTHS = { rent: 12, health: 12, education: 10, domestic: 13 };
  var PRESETS = {
    a: { gross: 4200000, spouse: false, children: 0, rent: 900000, notOwner: true, health: 150000, education: 0, domestic: 0 },
    b: { gross: 6500000, spouse: false, children: 2, rent: 0, notOwner: false, health: 400000, education: 500000, domestic: 320000 },
    c: { gross: 12000000, spouse: false, children: 0, rent: 1800000, notOwner: true, health: 350000, education: 0, domestic: 580000 }
  };

  var form = $('calc-form');
  var fields = {
    gross: $('f-gross'), children: $('f-children'), rent: $('f-rent'), notOwner: $('f-not-owner'),
    health: $('f-health'), education: $('f-education'), domestic: $('f-domestic')
  };
  var ownerRow = $('owner-row');
  var resultBody = $('r-body');
  var exampleChip = $('r-example');
  var presetButtons = form ? form.querySelectorAll('[data-preset]') : [];
  var lastSaving = null;

  function readForm() {
    return {
      gross: digits(fields.gross.value),
      spouse: form.querySelector('input[name="spouse"]:checked').value === 'si',
      children: Math.min(10, digits(fields.children.value)),
      rent: digits(fields.rent.value),
      notOwner: fields.notOwner.checked,
      health: digits(fields.health.value),
      education: digits(fields.education.value),
      domestic: digits(fields.domestic.value)
    };
  }

  function writeForm(v) {
    fields.gross.value = v.gross ? pesos.format(v.gross) : '';
    form.querySelector('input[name="spouse"][value="' + (v.spouse ? 'si' : 'no') + '"]').checked = true;
    fields.children.value = v.children;
    fields.rent.value = v.rent ? pesos.format(v.rent) : '';
    fields.notOwner.checked = v.notOwner;
    fields.health.value = v.health ? pesos.format(v.health) : '';
    fields.education.value = v.education ? pesos.format(v.education) : '';
    fields.domestic.value = v.domestic ? pesos.format(v.domestic) : '';
  }

  function setExample(key) {
    presetButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.preset === key)); });
    exampleChip.hidden = !key;
  }

  function breakdownRow(label, paid, allowed, hint) {
    return '<tr><th scope="row">' + label + '</th><td>' + money(paid) + '</td><td>' + money(allowed) +
      (hint ? ' <small>' + hint + '</small>' : '') + '</td></tr>';
  }

  function render() {
    var v = readForm();
    ownerRow.hidden = v.rent === 0;

    var yearly = {
      rent: v.rent * MONTHS.rent, health: v.health * MONTHS.health,
      education: v.education * MONTHS.education, domestic: v.domestic * MONTHS.domestic
    };
    var r = Calc.estimate({
      monthlyGross: v.gross, spouse: v.spouse, children: v.children,
      rentPaid: yearly.rent, notHomeowner: v.notOwner,
      healthPaid: yearly.health, educationPaid: yearly.education, domesticPaid: yearly.domestic
    });
    var html;

    if (v.gross === 0) {
      html = '<p class="result-message">Poné tu sueldo bruto para ver la estimación.</p>';
    } else if (r.taxBefore === 0) {
      html = '<p class="result-message">Con ese sueldo, en 2026 no te retuvieron Ganancias.</p><p>No necesitás Borrador.</p>';
    } else if (yearly.rent + yearly.health + yearly.education + yearly.domestic === 0) {
      html = '<p class="result-message">Sin estos gastos no hay nada para cargar con Borrador.</p>' +
        '<p>Con ese sueldo, la estimación del impuesto del año es de ' + money(r.taxBefore) + '.</p>';
    } else {
      var rows = '';
      if (yearly.rent) rows += r.rentSkipped
        ? breakdownRow('Alquiler', yearly.rent, 0, 'no se suma')
        : breakdownRow('Alquiler', yearly.rent, r.allowed.rent, r.allowed.rent < yearly.rent * 0.4 - 1 ? 'el tope' : 'el 40%');
      if (yearly.health) rows += breakdownRow('Prepaga', yearly.health, r.allowed.health, r.allowed.health < yearly.health - 1 ? 'el tope' : '');
      if (yearly.education) rows += breakdownRow('Educación', yearly.education, r.allowed.education, r.allowed.education < yearly.education - 1 ? 'el tope' : '10 cuotas');
      if (yearly.domestic) rows += breakdownRow('Personal de casa', yearly.domestic, r.allowed.domestic, r.allowed.domestic < yearly.domestic - 1 ? 'el tope' : 'con aguinaldo');

      var skipped = r.rentSkipped
        ? '<p class="result-when">El 40% del alquiler solo se puede restar si no sos dueño de ningún inmueble. No lo sumamos.</p>' : '';

      html = (r.saving > 0
        ? '<p class="result-line">Pagarías unos <span class="result-number"><span class="hl" id="r-number">' + money(r.saving) + '</span></span> menos por año.</p>' +
          '<p class="result-sub">Son unos ' + money(Math.round(r.saving / 12 / 100) * 100) + ' por mes.</p>' +
          '<p class="result-when">Lo verías en el recibo de abril o mayo, cuando tu empleador hace la liquidación anual.</p>'
        : '<p class="result-message">Con estos datos, la estimación no cambia.</p>') +
        skipped +
        '<table class="breakdown"><thead><tr><th scope="col">Gasto</th><th scope="col">Pagaste en el año</th><th scope="col">Se puede restar</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        '<details class="steps"' + (document.querySelector('#r-body .steps[open]') ? ' open' : '') + '><summary>Mirá la cuenta</summary><ol>' +
        '<li><span>Sueldo bruto del año, con aguinaldo</span><b>' + money(r.gross) + '</b></li>' +
        '<li><span>Aportes (17%, con tope)</span><b>− ' + money(r.contributions) + '</b></li>' +
        '<li><span>Deducciones que ya te aplica tu empleador</span><b>− ' + money(r.personal) + '</b></li>' +
        '<li><span>Impuesto sin cargar nada</span><b>' + money(r.taxBefore) + '</b></li>' +
        '<li><span>Gastos que se restan</span><b>− ' + money(r.allowedTotal) + '</b></li>' +
        '<li><span>Impuesto cargando tus gastos</span><b>' + money(r.taxAfter) + '</b></li>' +
        '<li class="total"><span>Diferencia</span><b>' + money(r.saving) + '</b></li>' +
        '</ol></details>';
    }

    resultBody.innerHTML = html;

    // Highlighter sweep whenever the figure changes.
    var number = $('r-number');
    if (number) {
      if (reducedMotion || lastSaving === null) number.classList.add('is-on');
      else requestAnimationFrame(function () { requestAnimationFrame(function () { number.classList.add('is-on'); }); });
    }
    lastSaving = r.saving;
  }

  if (form && Calc) {
    form.addEventListener('submit', function (e) { e.preventDefault(); });

    form.querySelectorAll('[data-money]').forEach(function (input) {
      input.addEventListener('input', function () {
        var n = digits(input.value);
        input.value = n ? pesos.format(n) : '';
        setExample(null);
        render();
      });
    });
    form.querySelectorAll('input[name="spouse"]').forEach(function (radio) {
      radio.addEventListener('change', function () { setExample(null); render(); });
    });
    fields.notOwner.addEventListener('change', function () { setExample(null); render(); });
    fields.children.addEventListener('input', function () {
      fields.children.value = Math.min(10, digits(fields.children.value));
      setExample(null);
      render();
    });
    form.querySelectorAll('[data-step]').forEach(function (button) {
      button.addEventListener('click', function () {
        var next = Math.max(0, Math.min(10, digits(fields.children.value) + Number(button.dataset.step)));
        fields.children.value = next;
        setExample(null);
        render();
      });
    });
    presetButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        writeForm(PRESETS[button.dataset.preset]);
        setExample(button.dataset.preset);
        render();
      });
    });

    render();
  }

  /* ── The 170 boxes ── */
  var piece = $('grid-piece');
  if (piece) {
    var index = 0;
    piece.querySelectorAll('.cells').forEach(function (cells) {
      var total = Number(cells.dataset.rows) * 5;
      var html = '';
      for (var i = 0; i < total; i++) html += '<i style="--i:' + (index++) + '"></i>';
      cells.innerHTML = html;
    });
    var count = $('grid-count');
    var modeButtons = piece.querySelectorAll('[data-mode]');
    var setMode = function (mode) {
      piece.dataset.mode = mode;
      modeButtons.forEach(function (b) { if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', String(b.dataset.mode === mode)); });
      count.textContent = mode === 'borrador' ? index + ' datos leídos y en orden.' : index + ' casilleros vacíos.';
    };
    modeButtons.forEach(function (b) {
      if (b.tagName === 'BUTTON') b.addEventListener('click', function () { setMode(b.dataset.mode); });
    });
    // Fill once, the first time the piece is on screen.
    if (!reducedMotion && 'IntersectionObserver' in window) {
      var pieceObserver = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        pieceObserver.disconnect();
        setTimeout(function () { setMode('borrador'); }, 900);
      }, { threshold: 0.5 });
      pieceObserver.observe(piece);
    }
  }

  /* ── Waitlist ── */
  var waitlist = $('waitlist');
  if (waitlist) {
    var message = $('waitlist-msg');
    var say = function (text, kind) { message.textContent = text; message.className = 'waitlist-msg ' + (kind || ''); };
    var send = function (method, done, failed) {
      var email = waitlist.email.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say('Revisá el mail: parece incompleto.', 'is-pending'); waitlist.email.focus(); return; }
      var endpoint = waitlist.dataset.endpoint;
      if (!endpoint) {
        // Deliberately honest: nothing is stored until the destination is decided.
        say('Pendiente: todavía falta conectar dónde se guarda la lista. Tu mail no se guardó.', 'is-pending');
        return;
      }
      say('Enviando…');
      fetch(endpoint, { method: method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email }) })
        .then(function (res) { if (!res.ok) throw new Error(String(res.status)); say(done, 'is-ok'); waitlist.reset(); })
        .catch(function () { say(failed, 'is-pending'); });
    };
    waitlist.addEventListener('submit', function (e) {
      e.preventDefault();
      send('POST', 'Listo. Te avisamos el día que abra.', 'No pudimos guardar tu mail. Probá de nuevo en un rato.');
    });
    // The answer is the same for an address that was not there, so it does not reveal who is on the list.
    $('waitlist-leave').addEventListener('click', function () {
      send('DELETE', 'Listo. Si tu mail estaba en la lista, ya lo borramos.', 'No pudimos borrar tu mail. Probá de nuevo en un rato.');
    });
  }

  /* ── Links that still need a destination ── */
  document.querySelectorAll('[data-pending]').forEach(function (link) {
    link.addEventListener('click', function (e) { e.preventDefault(); });
    link.title = 'Pendiente: esta página todavía no existe';
  });
})();
