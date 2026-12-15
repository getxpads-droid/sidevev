/* =====================================================================
   COMPANY DETAILS — edit ONLY here. Every [placeholder] on the footer and
   on the legal pages (personvern.html, vilkar.html, cookies.html) is filled
   from this file automatically.
   Leave a value starting with "[" to keep showing the placeholder.
   ===================================================================== */
window.COMPANY = {
  name:    "[Firmanavn]",   // legal company name, e.g. the ENK registered in Brønnøysund
  orgnr:   "[Org.nr.]",     // organisation number
  address: "[Adresse]",     // street address, postcode and city
  phone:   "[Telefon]",
  email:   "[E-post]",
  brand:   "Sidevev"        // service / brand name
};

(function () {
  var c = window.COMPANY || {};
  document.querySelectorAll("[data-company]").forEach(function (el) {
    var v = c[el.getAttribute("data-company")];
    if (v) el.textContent = v;
  });
  // email / phone links only become clickable once a real value is filled in
  document.querySelectorAll("[data-company-link]").forEach(function (el) {
    var k = el.getAttribute("data-company-link"), v = c[k] || "";
    if (v && v.charAt(0) !== "[") el.setAttribute("href", (k === "email" ? "mailto:" : "tel:") + v.replace(/\s+/g, ""));
  });
})();
