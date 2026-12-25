/* Display labels for fatwa categories.
   The category values stored in the database (and used by the filters) stay in plain
   ASCII, e.g. "Salah"; this only changes how they are shown on screen. */
(function (root) {
  const LABELS = {
    'Salah': 'Ṣalāh',
    'Zakaat': 'Zakāt',
    'Sawm': 'Ṣawm',
    'Sawm (Fasting)': 'Ṣawm (Fasting)',
    'Hajj & Umrah': 'Ḥajj & ʿUmrah'
  };
  root.catLabel = c => LABELS[c] || c;

  /* Category value -> colour class (see "category colors" in css/style.css). */
  const CLASSES = {
    'Salah': 'cat-salah', 'Zakaat': 'cat-zakaat', 'Sawm': 'cat-sawm', 'Sawm (Fasting)': 'cat-sawm',
    'Business & Finance': 'cat-business', 'Food & Drink': 'cat-food', 'Marriage & Family': 'cat-marriage',
    'Divorce': 'cat-divorce', 'Purification': 'cat-purification', 'Funerals': 'cat-funerals',
    'Hajj & Umrah': 'cat-hajj', 'Inheritance': 'cat-inheritance', 'Endowments': 'cat-endowments',
    'Oaths & Vows': 'cat-oaths', 'General': 'cat-general', 'Prohibition & Permissibility': 'cat-prohibition'
  };
  root.catClassOf = c => CLASSES[c] || 'cat-general';
})(window);
