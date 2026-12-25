/* ============================================================
   Shared site layout — navbar + footer, written once for every page.
   Usage: <script src="js/layout.js"></script> then an inline
   <script>layoutNav();</script> / <script>layoutFooter();</script> at the
   spot each belongs. The markup is inserted right where that inline script
   sits (synchronously, while the page parses), so main.js finds it as before.
   ============================================================ */
(function () {
  var LOGO = '<img src="images/logo.png" alt="Darul Iftaa Darul Uloom New York">';
  var DONATE = 'https://www.donorhubusa.com/donate/duny/website?';
  var ASK = 'contact.html?subject=fatwa';

  /* Pages that belong under another nav item (so it stays highlighted). */
  var SECTION = {
    'faculty-bio.html': 'faculty.html',
    'fatwa.html': 'iftaa.html',
    'article.html': 'articles.html',
    'reader.html': 'articles.html'
  };
  var page = location.pathname.split('/').pop() || 'index.html';
  var current = SECTION[page] || page;

  /* Navigation: plain links, and groups that open a menu. */
  var NAV = [
    { label: 'About', items: [
      ['about.html', 'About Us'], ['faculty.html', 'Faculty'],
      ['graduates.html', 'Graduates'], ['iftaa-course.html', 'Iftāʾ Course']
    ] },
    ['iftaa.html', 'Fatāwā'],
    { label: 'Resources', items: [
      ['library.html', 'Library'], ['articles.html', 'Research Papers'],
      ['magazine.html', 'Monthly Magazine'], ['events.html', 'Events']
    ] },
    ['zakat.html', 'Zakat Calculator']
  ];

  function isActive(href) { return href === current; }
  function cls(href) { return isActive(href) ? ' class="active" aria-current="page"' : ''; }
  function groupActive(g) { return g.items.some(function (l) { return isActive(l[0]); }); }
  function insert(html) {
    var here = document.currentScript;
    if (here && here.parentNode) here.insertAdjacentHTML('beforebegin', html);
    else document.body.insertAdjacentHTML('beforeend', html);
  }

  window.layoutNav = function () {
    var desktop = NAV.map(function (n, i) {
      if (Array.isArray(n)) return '<li><a href="' + n[0] + '"' + cls(n[0]) + '>' + n[1] + '</a></li>';
      var id = 'nav-menu-' + i;
      return '<li class="nav-dropdown">' +
        '<a href="' + n.items[0][0] + '" aria-haspopup="true" aria-controls="' + id + '"' + (groupActive(n) ? ' class="active"' : '') + '>' +
        n.label + ' <i class="fas fa-chevron-down nav-caret" aria-hidden="true"></i></a>' +
        '<div class="nav-dropdown-menu" id="' + id + '">' +
        n.items.map(function (l) { return '<a href="' + l[0] + '"' + cls(l[0]) + '>' + l[1] + '</a>'; }).join('') +
        '</div></li>';
    }).join('');

    var mobile = '<a href="index.html"' + cls('index.html') + '>Home</a>' + NAV.map(function (n) {
      if (Array.isArray(n)) return '<a href="' + n[0] + '"' + cls(n[0]) + '>' + n[1] + '</a>';
      return '<p class="mobile-nav-label">' + n.label + '</p>' +
        n.items.map(function (l) { return '<a class="mobile-sub-link" href="' + l[0] + '"' + cls(l[0]) + '>' + l[1] + '</a>'; }).join('');
    }).join('');

    insert(
'<nav class="navbar" aria-label="Main">' +
  '<div class="nav-inner">' +
    '<a href="index.html" class="nav-brand">' +
      '<div class="nav-logo">' + LOGO + '</div>' +
      '<div class="nav-title"><span>Darul Iftaa</span><span>Dept. of Darul Uloom New York</span></div>' +
    '</a>' +
    '<ul class="nav-links">' + desktop +
      '<li><a href="' + DONATE + '" target="_blank" rel="noopener">Donate</a></li>' +
      '<li><a href="' + ASK + '" class="nav-donate-btn">Ask a Question</a></li>' +
    '</ul>' +
    '<button class="hamburger" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-nav"><span></span><span></span><span></span></button>' +
  '</div>' +
  '<div class="mobile-nav" id="mobile-nav">' + mobile +
    '<a href="' + DONATE + '" target="_blank" rel="noopener">Donate</a>' +
    '<a href="' + ASK + '" class="btn btn-gold mobile-nav-cta">Ask a Question</a>' +
  '</div>' +
'</nav>');
  };

  window.layoutFooter = function () {
    var year = new Date().getFullYear();
    function list(items) { return items.map(function (l) { return '<li><a href="' + l[0] + '">' + l[1] + '</a></li>'; }).join(''); }
    insert(
'<footer class="footer">' +
  '<div class="container">' +
    '<div class="footer-grid">' +
      '<div class="footer-brand">' +
        '<div class="nav-logo footer-logo">' + LOGO + '</div>' +
        '<h3>Darul Iftaa Darul Uloom New York</h3>' +
        '<p class="tagline">Dept. of Darul Uloom New York</p>' +
        '<p>Free, confidential and authentic Islamic legal rulings for the Muslim community of New York, rooted in the Qurʾān and Sunnah.</p>' +
      '</div>' +
      '<div class="footer-col"><h4>Fatāwā &amp; Tools</h4><ul>' +
        list([['iftaa.html', 'Browse Fatāwā'], ['iftaa.html?saved=1', 'My Saved Fatāwā'], [ASK, 'Ask a Question'],['zakat.html', 'Zakat Calculator'], ['library.html', 'Library'], ['articles.html', 'Research Papers'], ['magazine.html', 'Monthly Magazine'], ['events.html', 'Events']]) +
      '</ul></div>' +
      '<div class="footer-col"><h4>About</h4><ul>' +
        list([['about.html', 'About Us'], ['faculty.html', 'Faculty'], ['graduates.html', 'Graduates'], ['iftaa-course.html', 'Iftāʾ Course'], ['contact.html', 'Contact Us']]) +
        '<li><a href="' + DONATE + '" target="_blank" rel="noopener">Donate</a></li>' +
      '</ul></div>' +
      '<div class="footer-col"><h4>Contact</h4>' +
        '<div class="footer-contact-item"><i class="fas fa-map-marker-alt" aria-hidden="true"></i><span>150-15 Hillside Avenue, Jamaica, NY 11432</span></div>' +
        '<div class="footer-contact-item"><i class="fas fa-phone" aria-hidden="true"></i><a href="tel:+12722753869">(272) 275-3869</a></div>' +
        '<div class="footer-contact-item"><i class="fas fa-envelope" aria-hidden="true"></i><a href="mailto:fatwa@duny.us">fatwa@duny.us</a></div>' +
        '<div class="footer-contact-item"><i class="fas fa-clock" aria-hidden="true"></i><span>Mon&ndash;Fri: 9:00 AM &ndash; 5:00 PM</span></div>' +
      '</div>' +
    '</div>' +
  '</div>' +
  '<div class="footer-bottom"><div class="container">' +
    '<p>&copy; ' + year + ' <span>Darul Iftaa Darul Uloom New York</span>. All rights reserved. &nbsp;|&nbsp; A department of Darul Uloom New York.</p>' +
  '</div></div>' +
'</footer>');
  };
})();
