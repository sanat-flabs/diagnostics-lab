/**
 * Build the runtime <script> injected before </body> (PRD §11 step 3).
 * - fires a one-time view beacon to the same-origin /api/track proxy, carrying
 *   client-only signals (referrer, language, timezone, screen, viewport, page)
 * - intercepts the first <form> submit, forwards it to /api/lead, shows a thank-you
 *
 * Beacons hit same-origin Next route handlers (which add the visitor user-agent
 * + IP and forward to the backend), so no cross-origin CORS issues.
 */
export function buildInjectedScript(slug, page = 'index') {
  const s = JSON.stringify(slug);
  const p = JSON.stringify(page);
  return `<script>
(function(){
  var slug = ${s}, page = ${p};
  function client(){
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch(e){}
    return {
      page: page,
      referrer: document.referrer || '',
      language: navigator.language || '',
      timezone: tz,
      screen: (window.screen ? (window.screen.width + 'x' + window.screen.height) : ''),
      viewport: (window.innerWidth + 'x' + window.innerHeight)
    };
  }
  try {
    var c = client(); c.slug = slug;
    fetch('/api/track', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(c)});
  } catch(e){}

  var form = document.querySelector('form');
  if (form) {
    form.addEventListener('submit', function(ev){
      ev.preventDefault();
      var fd = new FormData(form);
      var data = {};
      fd.forEach(function(v,k){ data[k]=v; });
      var btn = form.querySelector('button[type=submit],button:not([type])');
      if (btn){ btn.disabled = true; btn.dataset.t = btn.textContent; btn.textContent = 'Sending…'; }
      fetch('/api/lead', {method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({slug: slug, page: page, formData: data})})
        .then(function(r){ return r.json(); })
        .then(function(){
          form.innerHTML = '<div style="text-align:center;padding:2rem 0;font-weight:600">Thanks! We\\'ll be in touch shortly.</div>';
        })
        .catch(function(){
          if (btn){ btn.disabled=false; btn.textContent = btn.dataset.t || 'Send'; }
          alert('Something went wrong. Please try again.');
        });
    });
  }
})();
</script>`;
}
