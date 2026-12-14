// Theme: Auto (follow the system's light/dark setting), Night or Paper.
// Loaded in <head> of index.html and calc.html, before the page draws, so there is no flash.
// voronezh.css holds both palettes: night by default, paper when <html> has class="paper".
// The choice is saved as mgen5340.theme ('auto' | 'night' | 'paper'); the default is auto.
(function(){
  var KEY = 'mgen5340.theme', MODES = ['auto', 'night', 'paper'];
  var light = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  function get(){ try { var m = JSON.parse(localStorage.getItem(KEY)); return MODES.indexOf(m) >= 0 ? m : 'auto'; } catch(e){ return 'auto'; } }
  function apply(){
    var mode = get(), paper = mode === 'paper' || (mode === 'auto' && !!(light && light.matches));
    document.documentElement.classList.toggle('paper', paper);
    var b = document.getElementById('theme');
    if (b){ b.textContent = mode.toUpperCase(); b.title = 'Theme: ' + mode + (mode === 'auto' ? ' (follows the system, now ' + (paper ? 'paper' : 'night') + ')' : '') + '. Click to change.'; }
  }
  // Called by the theme button: auto -> night -> paper -> auto.
  window.cycleTheme = function(){
    var next = MODES[(MODES.indexOf(get()) + 1) % MODES.length];
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch(e){}
    apply();
  };
  window.applyTheme = apply;
  if (light && light.addEventListener) light.addEventListener('change', apply); // system switched while open
  apply();
})();
