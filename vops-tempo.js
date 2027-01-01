/* V-OPS 4.52.0 · Tempo geral, para quando não há METAR válido na tela.
   Fonte: MET Norway (api.met.no), licença CC BY 4.0, que aceita uso comercial com crédito. Não é METAR e não serve para operação.
   Sem permissão, usa o ponto do aeroporto. Com permissão, usa a região da pessoa arredondada a 0,1 grau (cerca de 11 km): a posição exata nunca é salva nem enviada. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.VOPSTempo = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';
  var URL_MET = 'https://api.met.no/weatherapi/locationforecast/2.0/compact', K_CACHE = 'vops_tempo_v1', K_REG = 'vops_tempo_reg';
  var PONTOS = { SBJR: [-22.99, -43.37], SBMI: [-22.92, -42.83], SBCB: [-22.92, -42.07], SBME: [-22.34, -41.77], SBFS: [-22.03, -41.06], SBVT: [-20.26, -40.29] };
  var HORAS = 12, ERRO_MS = 10 * 60000, falhou = {}, indo = {}, posTs = 0;
  function jget(k, d) { try { var v = JSON.parse(root.localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function jset(k, v) { try { root.localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function num(v) { return typeof v === 'number' && isFinite(v); }
  function aprox(lat, lon) { return [Math.round(lat * 10) / 10, Math.round(lon * 10) / 10]; }
  function regiao() { var r = jget(K_REG, null); return Array.isArray(r) && num(r[0]) && num(r[1]) && Math.abs(r[0]) <= 90 && Math.abs(r[1]) <= 180 ? aprox(r[0], r[1]) : null; }
  function ponto(base) {
    var r = regiao(); if (r) return { lat: r[0], lon: r[1], nome: 'sua região' };
    var p = base && PONTOS[base.icao]; return p ? { lat: p[0], lon: p[1], nome: base.cid || base.nome } : null;
  }
  function chave(p) { return p.lat + ',' + p.lon; }

  function texto(cod) {
    var c = String(cod || '').replace(/_(day|night|polartwilight)$/, ''), tr = /andthunder$/.test(c); c = c.replace(/andthunder$/, '');
    var t = { clearsky: 'Céu limpo', fair: 'Poucas nuvens', partlycloudy: 'Parcialmente nublado', cloudy: 'Nublado', fog: 'Nevoeiro', lightrain: 'Chuva fraca', rain: 'Chuva', heavyrain: 'Chuva forte', lightrainshowers: 'Pancadas fracas de chuva', rainshowers: 'Pancadas de chuva', heavyrainshowers: 'Pancadas fortes de chuva' }[c] || (/snow|sleet/.test(c) ? 'Neve ou granizo' : '');
    return t && tr ? t + ' com trovoada' : t;
  }
  /* Guarda só as próximas horas e só o que aparece na tela. */
  function ler(j) {
    var s = j && j.properties && j.properties.timeseries; if (!Array.isArray(s)) return [];
    return s.slice(0, HORAS).map(function (x) {
      var d = x && x.data || {}, i = d.instant && d.instant.details || {}, n = d.next_1_hours || d.next_6_hours || {}, t = Date.parse(x && x.time);
      return num(t) && num(i.air_temperature) ? { t: t, c: Math.round(i.air_temperature), u: num(i.relative_humidity) ? Math.round(i.relative_humidity) : null, v: num(i.wind_speed) ? Math.round(i.wind_speed * 3.6) : null, s: texto(n.summary && n.summary.symbol_code) } : null;
    }).filter(Boolean);
  }
  function agora(p, t) {
    var c = p && jget(K_CACHE, {})[chave(p)], l = c && Array.isArray(c.h) ? c.h.filter(function (x) { return x && num(x.t) && num(x.c) && x.t <= t + 30 * 60000; }) : [], x = l[l.length - 1];
    return x && t - x.t < 90 * 60000 ? x : null;
  }
  /* Os termos pedem respeitar o Expires e não repetir a consulta antes dele. */
  function atualizar(base) {
    return reposiciona().then(function () {
      var p = ponto(base), t = Date.now(); if (!p || !root.fetch || root.navigator && root.navigator.onLine === false) return false;
      var k = chave(p), c = jget(K_CACHE, {})[k]; if (indo[k]) return false;
      if (c && c.ate > t && agora(p, t) || t - (falhou[k] || 0) < ERRO_MS) return false;
      indo[k] = 1;
      return root.fetch(URL_MET + '?lat=' + p.lat + '&lon=' + p.lon, { credentials: 'omit' }).then(function (r) {
        if (!r.ok) throw new Error('tempo ' + r.status);
        var e = Date.parse(r.headers.get('Expires') || ''); return r.json().then(function (j) {
          var h = ler(j); if (!h.length) throw new Error('tempo vazio');
          var m = jget(K_CACHE, {}), novo = {}; Object.keys(m).forEach(function (q) { if (m[q] && m[q].ate > t - 12 * 36e5) novo[q] = m[q]; });
          novo[k] = { ate: Math.min(Math.max(num(e) ? e : 0, t + 30 * 60000), t + 3 * 36e5) + Math.floor(Math.random() * 3e5), h: h }; return jset(K_CACHE, novo);
        });
      }).catch(function () { falhou[k] = t; return false; }).then(function (v) { delete indo[k]; return v; });
    });
  }

  function pegar() {
    return new Promise(function (ok, ruim) {
      var g = root.navigator && root.navigator.geolocation; if (!g) return ruim({ code: 2 });
      g.getCurrentPosition(function (p) { jset(K_REG, aprox(p.coords.latitude, p.coords.longitude)); posTs = Date.now(); ok(true); }, ruim, { enableHighAccuracy: false, timeout: 15000, maximumAge: 36e5 });
    });
  }
  /* Quem já deixou pode ter mudado de lugar. Só olha de novo se a permissão continua dada, para nunca abrir pergunta sozinho. */
  function reposiciona() {
    if (!regiao() || Date.now() - posTs < 3 * 36e5) return Promise.resolve();
    posTs = Date.now();
    try { return root.navigator.permissions.query({ name: 'geolocation' }).then(function (s) { return s.state === 'granted' ? pegar() : null; }).catch(function () {}); } catch (e) { return Promise.resolve(); }
  }
  function esquecer() { try { root.localStorage.removeItem(K_REG); } catch (e) {} }
  return { PONTOS: PONTOS, aprox: aprox, texto: texto, ler: ler, ponto: ponto, agora: agora, atualizar: atualizar, regiao: regiao, usarRegiao: pegar, esquecer: esquecer };
});
