(function () {
  var panel = document.getElementById('reader');
  if (!panel) return;
  var scroller = document.getElementById('reader-scroll');
  var pages = document.getElementById('reader-pages');
  var status = document.getElementById('reader-status');
  var count = document.getElementById('reader-count');
  var PDF = '../assets/papers/Green-Growth-Controversy-Analysis.pdf';
  var pdf = null, loading = false, lastFocus = null, io = null, rendered = {};

  function open() {
    lastFocus = document.activeElement;
    panel.hidden = false;
    document.documentElement.classList.add('reader-open');
    scroller.focus({ preventScroll: true });
    if (!pdf && !loading) load();
  }
  function close() {
    panel.hidden = true;
    document.documentElement.classList.remove('reader-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function fallback() {
    status.innerHTML = 'The reader could not load. <a class="u" href="' + PDF + '" target="_blank" rel="noopener" style="color:#fff;text-decoration:underline">Open the PDF</a> instead.';
  }

  function load() {
    if (!window.pdfjsLib) { setTimeout(function () { window.pdfjsLib ? load() : fallback(); }, 800); return; }
    loading = true;
    pdfjsLib.GlobalWorkerOptions.workerSrc = '../assets/vendor/pdfjs/pdf.worker.min.js';
    pdfjsLib.getDocument(PDF).promise.then(function (doc) {
      pdf = doc;
      count.textContent = doc.numPages + ' pages';
      status.textContent = '';
      buildPages();
    }).catch(fallback);
  }

  function buildPages() {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) renderPage(e.target);
      });
    }, { root: scroller, rootMargin: '1200px 0px' });
    var chain = Promise.resolve();
    for (var n = 1; n <= pdf.numPages; n++) {
      (function (n) {
        var box = document.createElement('div');
        box.className = 'reader-page';
        box.dataset.n = n;
        pages.appendChild(box);
        chain = chain.then(function () { return pdf.getPage(n); }).then(function (pg) {
          var v = pg.getViewport({ scale: 1 });
          box.style.setProperty('--ar', v.width / v.height);
          io.observe(box);
        });
      })(n);
    }
  }

  function renderPage(box) {
    var n = +box.dataset.n;
    if (rendered[n]) return;
    rendered[n] = true;
    pdf.getPage(n).then(function (pg) {
      var w = box.clientWidth || 800;
      var base = pg.getViewport({ scale: 1 });
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var vp = pg.getViewport({ scale: (w / base.width) * dpr });
      var c = document.createElement('canvas');
      c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
      return pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise.then(function () { box.appendChild(c); });
    }).catch(function () { rendered[n] = false; });
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-reader]')) { e.preventDefault(); open(); }
  });
  document.getElementById('reader-close').addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) close(); });
  if (location.hash === '#read') open();
})();
