// IToolbox shared site script. Keep identical in both repos.
(function () {
  // Mobile menu
  var toggle = document.querySelector('.menu-toggle');
  var links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.addEventListener('click', function (e) {
      if (e.target.closest('a')) { links.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
    });
  }

  // Footer year
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // Contact form
  // If the form has a data-endpoint (for example a Formspree URL), messages are
  // POSTed there. Without one, the form opens the visitor's email app with the
  // message filled in, so nothing is silently lost.
  var form = document.getElementById('contact-form');
  if (!form) return;

  // Pre-select the product when arriving from products.itoolbox.tech (?interest=bantai)
  var interest = new URLSearchParams(location.search).get('interest');
  var select = form.querySelector('#interest');
  if (interest && select && select.querySelector('option[value="' + interest + '"]')) {
    select.value = interest;
  }

  var note = form.querySelector('.form-note');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = new FormData(form);
    var endpoint = form.getAttribute('data-endpoint');
    if (endpoint) {
      fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
        .then(function (r) {
          if (!r.ok) throw new Error(r.status);
          form.reset();
          note.textContent = 'Thanks! Your message was sent. We usually reply within two business days.';
        })
        .catch(function () {
          note.textContent = 'Sorry, the message could not be sent. Please email us directly at ' + form.dataset.email + '.';
        });
      return;
    }
    var label = select ? select.options[select.selectedIndex].text : '';
    var subject = 'Website inquiry: ' + label;
    var body = 'Name: ' + data.get('name') + '\nEmail: ' + data.get('email') +
      '\nOrganization: ' + (data.get('company') || '-') + '\nInterest: ' + label + '\n\n' + data.get('message');
    location.href = 'mailto:' + form.dataset.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    note.textContent = 'Your email app should open with the message ready to send. If it does not, email us at ' + form.dataset.email + '.';
  });
})();
