/* Estadísticas sin cookies de letradeley.es (GoatCounter, D-027, 26/11/2026).
   Además de las visitas (las cuenta count.js), cuenta unas pocas acciones, siempre en cifras de conjunto:
   - test empezado y test terminado en los tests gratis (aviso «ldl:sesion» del motor);
   - clics en «Avísame cuando salga», «Comprar», Telegram, Instagram y en los enlaces de correo.
   No usa cookies ni guarda nada en el dispositivo. count.js no cuenta nada en local (localhost o file://), así que las
   pruebas con Playwright no ensucian los datos. */
(function () {
  var pendientes = [];
  var pagina = location.pathname.replace(/^\/+|\/+$/g, "") || "inicio";

  function listo() {
    return window.goatcounter && typeof window.goatcounter.count === "function";
  }
  function contar(ruta, titulo) {
    if (!listo()) {
      if (pendientes.length < 20) pendientes.push([ruta, titulo]);
      return;
    }
    try { window.goatcounter.count({ path: ruta, title: titulo || ruta, event: true }); } catch (e) {}
  }
  // count.js se carga en diferido: lo que pase antes se cuenta en cuanto esté listo (como mucho, 10 segundos)
  var intentos = 0;
  var espera = setInterval(function () {
    if (listo() || ++intentos > 40) {
      clearInterval(espera);
      if (listo()) pendientes.splice(0).forEach(function (p) { contar(p[0], p[1]); });
    }
  }, 250);

  // Clics en los enlaces que importan, también en los que pinta el motor de los tests después de cargar
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    var h = a.href || "";
    var tipo = /gumroad\.com\/subscribe|\/avisame\/?(#.*)?$/.test(h) ? "avisame"
      : /^mailto:/.test(h) ? "correo"
      : /gumroad\.com\/l\/|buy\.stripe\.com\//.test(h) ? "comprar"
      : /(^|\/\/)t\.me\//.test(h) ? "telegram"
      : /instagram\.com\//.test(h) ? "instagram" : null;
    if (tipo) contar(tipo + "/" + pagina, tipo + " · " + pagina);
    // «Comprar» por anuncio (Director, 24/12/2026): copia con la campaña y el anuncio, si se llegó desde uno
    if (tipo === "comprar" && campana) contar("comprar/" + campana + "/" + anuncio + "/" + pagina, "Comprar · " + campana + " · " + anuncio + " · " + pagina);
  }, true);

  // Anuncios (CEO y Analista, 20/12/2026): si se llega con utm_campaign, un evento «anuncio/<utm_content>» y, en los
  // tests, una copia de «empezado» y «terminado» con la campaña y el anuncio. Solo se lee la dirección de esta visita:
  // no se guarda nada en el dispositivo, así que si se cambia de página la campaña ya no viaja.
  function limpio(v) { return String(v || "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40); }
  var campana = "", anuncio = "";
  try {
    var q = new URLSearchParams(location.search);
    campana = limpio(q.get("utm_campaign"));
    anuncio = limpio(q.get("utm_content")) || "sin-anuncio";
  } catch (e) {}
  if (campana) contar("anuncio/" + anuncio, "Anuncio " + anuncio + " · " + campana + " · " + pagina);

  // Tests gratis: empezados y terminados (los de siempre, sin cambios, más su copia con la campaña si la hay)
  document.addEventListener("ldl:sesion", function (e) {
    var d = e.detail || {};
    var fase = d.fase === "inicio" ? "empezado" : d.fase === "fin" ? "terminado" : "";
    if (!fase) return;
    // La tanda extra de 20 preguntas del pack se cuenta aparte, para no mezclarla con los tests gratis
    if (d.extra) {
      contar("pack20-" + fase + "/" + pagina, "Tanda del pack " + fase + " · " + pagina);
      if (campana) contar("pack20-" + fase + "/" + campana + "/" + anuncio + "/" + pagina, "Tanda del pack " + fase + " · " + campana + " · " + anuncio);
      return;
    }
    contar("test-" + fase + "/" + pagina, "Test " + fase + " · " + pagina);
    if (campana) contar("test-" + fase + "/" + campana + "/" + anuncio + "/" + pagina,
                        "Test " + fase + " · " + campana + " · " + anuncio + " · " + pagina);
  });
})();
