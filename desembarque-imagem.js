/* V-OPS 4.34.0 · Modelo mestre SVG do Gerador Visual de Desembarque.
   O SVG controla posições, dimensões e tipografia. O PNG e o PDF são exportados do mesmo modelo. */
(function (root) {
  'use strict';

  function text(value) { return String(value == null ? '' : value).replace(/\s+/g, ' ').trim(); }
  function key(value) { return text(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR'); }
  function esc(value) { return String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;'); }
  function formatTime(value) {
    var v = text(value);
    var m = v.match(/\b(\d{1,2})\s*[hH:]\s*(\d{2})\b/);
    if (!m) return '';
    var hh = Number(m[1]), mm = Number(m[2]);
    if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return '';
    return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  }
  function aircraftLine(prefix, time) {
    prefix = text(prefix).toUpperCase();
    time = formatTime(time);
    if (!prefix || !time) return '';
    return 'Aeronave ' + prefix + ' completou a missão e pousou no Aerojac aprox às ' + time;
  }
  function destinationGroups(passengers) {
    var groups = [], byDestination = Object.create(null);
    (passengers || []).forEach(function (p) {
      var name = text(p && p.name);
      if (!name) return;
      var destination = text(p.destination) || '';
      var k = key(destination || '__sem_destino__');
      if (!byDestination[k]) {
        byDestination[k] = { destination: destination, passengers: [] };
        groups.push(byDestination[k]);
      }
      byDestination[k].passengers.push({ name: name, status: text(p.status) });
    });
    return groups;
  }
  function fromVehicles(input) {
    input = input || {};
    var time = formatTime(input.arrivalTime);
    var vehicles = (input.vehicles || []).map(function (v) {
      var passengers = (v.passengers || []).map(function (p) {
        return { name: text(p.name), destination: text(p.destination), status: text(p.status) };
      }).filter(function (p) { return !!p.name; });
      return { number: text(v.number) || 'SEM NÚMERO', groups: destinationGroups(passengers) };
    }).filter(function (v) { return v.groups.length > 0; });
    return {
      company: text(input.company) || 'MODEC',
      branding: input.branding && typeof input.branding === 'object' ? input.branding : {},
      prefix: text(input.prefix).toUpperCase(), arrivalTime: time,
      aircraftLine: aircraftLine(input.prefix, time), vehicles: vehicles,
      pendingPassengers: (input.pendingPassengers || []).map(text).filter(Boolean),
      preposto: text(input.preposto),
      footer: text(input.preposto) ? 'Desembarque realizado pelo preposto ' + text(input.preposto) + '.' : 'Desembarque realizado corretamente.'
    };
  }
  function parseManual(report, context) {
    context = context || {};
    var lines = String(report || '').replace(/\r/g, '').split('\n');
    var rawPrefix = '', rawTime = '', aircraftText = '';
    lines.forEach(function (line) { if (!aircraftText && /\baeronave\b/i.test(line)) aircraftText = text(line.replace(/^[\s🛩🚁]+/u, '')); });
    var prefixMatch = (aircraftText || String(report || '')).match(/\b([A-Z]{2}-[A-Z]{3})\b/i);
    rawPrefix = prefixMatch ? prefixMatch[1].toUpperCase() : text(context.prefix).toUpperCase();
    var timeMatch = (aircraftText || String(report || '')).match(/\b(\d{1,2})\s*[hH:]\s*(\d{2})\b/);
    rawTime = timeMatch ? timeMatch[1] + ':' + timeMatch[2] : context.arrivalTime;
    var time = formatTime(rawTime), vehicles = [], current = null, waiting = [];
    function flush(destination) {
      if (!waiting.length || !current) { waiting = []; return; }
      waiting.forEach(function (p) { p.destination = text(destination); });
      current.passengers = current.passengers.concat(waiting); waiting = [];
    }
    function ensureCar(number) { if (current) flush(''); current = { number: text(number) || 'SEM NÚMERO', passengers: [] }; vehicles.push(current); }
    lines.forEach(function (line) {
      var s = text(line); if (!s) return;
      var car = s.match(/(?:🚘\s*)?\bCarro\s*(\d{2,3}|sem\s+n[uú]mero)\b/i);
      if (car) { ensureCar(/^sem/i.test(car[1]) ? 'SEM NÚMERO' : car[1]); return; }
      if (/^Atendimento finalizado|^Desembarque realizado|^Informações de desembarque|^Previsão de retorno|^Colaboradores Modec/i.test(s)) return;
      var destination = s.match(/^(?:📍|📌|Destino\s*:)\s*(.+)$/u);
      if (destination) { flush(destination[1]); return; }
      var passenger = s.match(/^(?:🚹|👤|🧍|•)\s*(.+)$/u);
      if (passenger) {
        if (!current) ensureCar('SEM NÚMERO');
        var inline = passenger[1].match(/^(.+?)\s+[—–|]\s+(.+)$/);
        if (inline) current.passengers.push({ name: text(inline[1]), destination: text(inline[2]), status: '' });
        else waiting.push({ name: text(passenger[1]), destination: '', status: '' });
        return;
      }
      var pair = s.match(/^(.{5,}?)\s*\|\s*(.{3,})$/);
      if (pair && !/^(passageiro|nome)\s*\|/i.test(s)) {
        if (!current) ensureCar('SEM NÚMERO'); flush('');
        current.passengers.push({ name: text(pair[1]), destination: text(pair[2]), status: '' });
      }
    });
    if (current) flush('');
    var data = fromVehicles({ prefix: rawPrefix, arrivalTime: time, vehicles: vehicles, preposto: context.preposto, company: context.company, branding: context.branding });
    return { ok: !!data.aircraftLine && data.vehicles.length > 0, data: data, errors: validationErrors(data) };
  }
  function validationErrors(data) {
    var errors = [];
    if (!data || !data.prefix) errors.push('Informe ou identifique a matrícula da aeronave.');
    if (!data || !data.arrivalTime) errors.push('Informe ou identifique o horário de pouso no formato HH:MM.');
    if (!data || !data.vehicles || !data.vehicles.length) errors.push('Nenhum veículo com passageiros foi identificado.');
    return errors;
  }
  function resolveBranding(data) {
    var source = data && data.branding && typeof data.branding === 'object' ? data.branding : {};
    function color(value, fallback) { return /^#[0-9a-f]{6}$/i.test(String(value || '')) ? String(value) : fallback; }
    var company = text(source.companyName) || text(data && data.company) || 'MODEC';
    return {
      companyName: company, logoText: text(source.logoText) || company,
      primary: color(source.primary, '#06213D'), accent: color(source.accent, '#E51B2A'),
      background: color(source.background, '#FFFFFF'), surface: color(source.surface, '#FFFFFF'),
      border: color(source.border, '#D6DCE3'), divider: color(source.divider, '#DCE1E7'),
      secondarySurface: color(source.secondarySurface, '#EAF0F5'), text: color(source.text, '#101D2B'),
      muted: color(source.muted, '#536274'), lightText: color(source.lightText, '#EAF0F6'),
      secondaryText: color(source.secondaryText, '#1E2B39'), missingDestination: color(source.missingDestination, '#A32635')
    };
  }

  function wrapWords(value, maxChars) {
    var words = text(value).split(' ').filter(Boolean), lines = [], line = '';
    words.forEach(function (word) {
      var test = line ? line + ' ' + word : word;
      if (line && test.length > maxChars) { lines.push(line); line = word; }
      else line = test;
    });
    if (line) lines.push(line);
    return lines.length ? lines : [''];
  }
  function svgText(x, y, value, size, weight, fill, anchor, extra) {
    return '<text x="' + x + '" y="' + y + '" font-family="Arial,Helvetica,sans-serif" font-size="' + size + '" font-weight="' + weight + '" fill="' + fill + '" text-anchor="' + (anchor || 'start') + '"' + (extra || '') + '>' + esc(value) + '</text>';
  }
  function svgLines(x, y, lines, size, weight, fill, lineHeight, anchor) {
    return '<text x="' + x + '" y="' + y + '" font-family="Arial,Helvetica,sans-serif" font-size="' + size + '" font-weight="' + weight + '" fill="' + fill + '" text-anchor="' + (anchor || 'start') + '">' + lines.map(function (line, i) { return '<tspan x="' + x + '" dy="' + (i === 0 ? 0 : lineHeight) + '">' + esc(line) + '</tspan>'; }).join('') + '</text>';
  }
  function carIcon(x, y, color) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(.68)" fill="none" stroke="' + color + '" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 48 L18 19 Q21 11 31 11 H69 Q79 11 82 19 L92 48 V57 Q92 63 86 63 H14 Q8 63 8 57 Z"/><path d="M22 43 L29 21 H71 L78 43 Z M8 49 H92"/><path d="M19 63 a6 6 0 1 0 12 0 M69 63 a6 6 0 1 0 12 0"/></g>';
  }
  function personIcon(x, y, color) {
    return '<g transform="translate(' + x + ' ' + y + ')" fill="' + color + '"><circle cx="12" cy="8" r="8"/><path d="M1 33 Q2 18 12 18 Q22 18 23 33 Z"/></g>';
  }
  function pinIcon(x, y, color) {
    return '<g transform="translate(' + x + ' ' + y + ')" fill="' + color + '"><path d="M16 0 C7 0 0 7 0 16 C0 29 16 46 16 46 C16 46 32 29 32 16 C32 7 25 0 16 0 Z"/><circle cx="16" cy="16" r="6" fill="#FFFFFF"/></g>';
  }
  function helicopterIcon(x, y, color) {
    return '<g transform="translate(' + x + ' ' + y + ')" fill="none" stroke="' + color + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M28 18 H145 M86 18 V35 M50 35 Q54 20 82 20 H117 Q145 20 151 43 L148 58 H63 Q45 56 50 35 Z M148 42 L174 34 L179 22 M174 34 H188 M68 59 L58 69 H143 L134 59"/><path d="M76 35 V56 M117 35 L127 55"/></g>';
  }
  function logoMark(cx, cy) {
    return '<g><circle cx="' + cx + '" cy="' + cy + '" r="39" fill="#FFFFFF"/><path d="M' + (cx-33) + ' ' + cy + ' A33 33 0 0 1 ' + (cx+33) + ' ' + cy + ' L' + cx + ' ' + (cy+1) + ' Z" fill="#E51B2A"/><path d="M' + (cx-33) + ' ' + cy + ' A33 33 0 0 0 ' + (cx+33) + ' ' + cy + ' L' + cx + ' ' + (cy-1) + ' Z" fill="#1767A5"/><path d="M' + (cx-35) + ' ' + (cy-3) + ' H' + (cx+35) + ' V' + (cy+5) + ' H' + (cx-35) + ' Z" fill="#FFFFFF"/><text x="' + cx + '" y="' + (cy+11) + '" font-family="Arial,Helvetica,sans-serif" font-size="37" font-weight="900" text-anchor="middle" fill="#111820">M</text></g>';
  }
  function rowLayout(vehicle, passengerWidth, destinationWidth) {
    var groups = (vehicle.groups || []).map(function (g) {
      var names = (g.passengers || []).map(function (p) {
        var lines = wrapWords(p.name + (p.status ? ' · ' + p.status : ''), Math.max(18, Math.floor((passengerWidth - 40) / 12.5)));
        return { name: p.name, status: p.status || '', lines: lines };
      });
      var passengerLines = names.reduce(function (sum, n) { return sum + n.lines.length; }, 0);
      var destination = g.destination || 'DESTINO NÃO INFORMADO';
      var destinationLines = wrapWords(destination, Math.max(16, Math.floor((destinationWidth - 50) / 12.0)));
      var passengersH = passengerLines * 31 + 10;
      var destinationH = destinationLines.length * 28 + 20;
      return { destination: destination, destinationLines: destinationLines, names: names, height: Math.max(62, passengersH, destinationH) };
    });
    return { groups: groups, height: Math.max(132, groups.reduce(function (n, g) { return n + g.height; }, 0) + Math.max(0, groups.length - 1) * 10 + 8) };
  }
  function layoutFor(data) {
    var side = 1254, rows = [], pendingLines = [], pendingH = 0, rowStart = 486, margin = 20, footerH = 90;
    for (var pass = 0; pass < 4; pass++) {
      var contentX = 350, contentRight = side - 25, contentW = contentRight - contentX;
      var dividerX = contentX + contentW * 0.64;
      var passengerWidth = dividerX - contentX - 48;
      var destinationX = dividerX + 32;
      var destinationWidth = contentRight - destinationX - 8;
      rows = (data.vehicles || []).map(function (v) { return { vehicle: v, layout: rowLayout(v, passengerWidth, destinationWidth) }; });
      pendingLines = data.pendingPassengers && data.pendingPassengers.length ? wrapWords(data.pendingPassengers.join(' · '), Math.floor((side - 100) / 15)) : [];
      pendingH = pendingLines.length ? 82 + (pendingLines.length - 1) * 28 : 0;
      var bottom = rowStart + rows.reduce(function (sum, r, i) { return sum + r.layout.height + (i < rows.length - 1 ? 12 : 0); }, 0) + (pendingH ? 12 + pendingH : 0);
      var needed = Math.max(1254, bottom + 25 + footerH + 24);
      if (needed <= side) break;
      side = Math.ceil(needed / 50) * 50;
    }
    var x = margin, width = side - margin * 2, contentX2 = 350, contentRight2 = side - 25;
    var contentW2 = contentRight2 - contentX2, dividerX2 = contentX2 + contentW2 * 0.64;
    return { side: side, x: x, width: width, contentX: contentX2, contentRight: contentRight2, dividerX: dividerX2, destinationX: dividerX2 + 32, passengerWidth: dividerX2 - contentX2 - 48, destinationWidth: contentRight2 - (dividerX2 + 32) - 8, rows: rows, pendingLines: pendingLines, pendingH: pendingH, rowStart: rowStart, footerH: footerH };
  }
  function createSVG(data) {
    var errors = validationErrors(data);
    if (errors.length) throw new Error(errors.join(' '));
    var theme = resolveBranding(data), L = layoutFor(data), side = L.side, out = [];
    var navy = theme.primary, red = theme.accent, muted = theme.muted, textColor = theme.text;
    out.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + side + '" height="' + side + '" viewBox="0 0 ' + side + ' ' + side + '">');
    out.push('<rect width="' + side + '" height="' + side + '" fill="' + theme.background + '"/>');

    /* Cabeçalho mestre: faixa superior MODEC com recorte central e linhas laterais. */
    out.push('<path d="M0 0 H' + side + ' V53 H900 Q879 53 862 70 L836 94 Q821 107 799 107 H456 Q434 107 417 91 L389 63 Q373 48 352 48 H0 Z" fill="' + navy + '"/>');
    out.push('<path d="M0 54 H352 L370 69 H0 Z M900 54 H' + side + ' V69 H882 Z" fill="' + red + '"/>');
    out.push('<path d="M0 69 H370 L382 79 H0 Z M882 79 L894 69 H' + side + ' V79 Z" fill="#FFFFFF"/>');
    out.push(logoMark(side / 2 - 145, 47));
    out.push(svgText(side / 2 - 94, 63, theme.logoText, 55, 800, '#FFFFFF'));

    /* Título e pictograma do helicóptero — nenhuma barra atravessa o helicóptero. */
    var heroShift = Math.max(0, (side - 1254) / 2);
    out.push('<g transform="translate(' + heroShift + ' 0)">');
    out.push('<rect x="77" y="111" width="258" height="139" rx="22" fill="' + navy + '"/>');
    out.push(helicopterIcon(115, 145, '#FFFFFF'));
    out.push('<rect x="360" y="113" width="10" height="135" rx="5" fill="' + red + '"/>');
    out.push(svgText(412, 193, 'DESEMBARQUE', 91, 800, navy));
    out.push(svgText(414, 245, 'RETORNO DE OPERAÇÃO', 48, 700, '#5A5D62'));
    out.push('</g>');

    /* Faixa de retorno da aeronave. */
    out.push('<rect x="25" y="270" width="' + (side - 50) + '" height="105" rx="21" fill="#E4EDF5"/>');
    var flightMessage = 'Aeronave ' + data.prefix + ' completou a missão e pousou no Aerojac aprox às ' + data.arrivalTime;
    var flightLines = wrapWords(flightMessage, Math.max(42, Math.floor((side - 110) / 17)));
    out.push(svgLines(side / 2, flightLines.length > 1 ? 321 : 336, flightLines, 29, 700, '#071F37', 36, 'middle'));

    /* Tarja principal. */
    out.push('<rect x="24" y="392" width="' + (side - 48) + '" height="72" rx="16" fill="' + navy + '"/>');
    out.push('<path d="M' + (side - 90) + ' 392 H' + (side - 24) + ' V464 H' + (side - 72) + ' Z" fill="' + red + '"/>');
    /* Ícone e título acompanham o centro do cabeçalho em pranchas maiores. */
    out.push('<g transform="translate(' + heroShift + ' 0)">');
    out.push('<g fill="#FFFFFF"><circle cx="108" cy="416" r="13"/><circle cx="143" cy="411" r="15"/><circle cx="178" cy="416" r="13"/><path d="M82 450 Q83 428 108 428 Q130 428 132 450 Z M111 454 Q113 429 143 429 Q173 429 175 454 Z M154 450 Q156 428 178 428 Q201 428 203 450 Z"/></g>');
    out.push(svgText(238, 439, 'INFORMAÇÕES DE DESEMBARQUE', 31, 800, '#FFFFFF'));
    out.push('</g>');
    out.push(svgText(side - 112, 438, theme.companyName, 17, 800, '#E7EDF3', 'end'));

    /* Cabeçalho das colunas. */
    out.push(svgText(353, 480, 'PASSAGEIROS', 16, 800, muted));
    out.push(svgText(L.destinationX + 6, 480, 'DESTINO', 16, 800, muted));

    var y = L.rowStart;
    L.rows.forEach(function (row, rowIndex) {
      var h = row.layout.height, vehicle = row.vehicle;
      out.push('<rect x="20" y="' + y + '" width="' + (side - 40) + '" height="' + h + '" rx="18" fill="#FFFFFF" stroke="' + theme.border + '" stroke-width="1.6"/>');
      /* O bloco azul do carro tem 300 × 132 em todos os veículos, independentemente do conteúdo. */
      out.push('<rect x="21" y="' + (y + 1) + '" width="300" height="130" rx="17" fill="' + navy + '"/>');
      out.push(carIcon(137, y + 4, '#FFFFFF'));
      out.push(svgText(171, y + 89, 'CARRO', 18, 800, '#FFFFFF', 'middle'));
      out.push(svgText(171, y + 119, vehicle.number === 'SEM NÚMERO' ? '—' : vehicle.number, 34, 800, '#FFFFFF', 'middle'));

      var groupY = y + 8;
      row.layout.groups.forEach(function (group, gi) {
        if (gi) out.push('<line x1="350" y1="' + (groupY - 5) + '" x2="' + (side - 28) + '" y2="' + (groupY - 5) + '" stroke="' + theme.divider + '" stroke-width="2"/>');
        var totalPassengerLines = group.names.reduce(function (s, n) { return s + n.lines.length; }, 0);
        var nameBlockH = totalPassengerLines * 35;
        var py = groupY + Math.max(27, (group.height - nameBlockH) / 2 + 20);
        group.names.forEach(function (p) {
          out.push(personIcon(365, py - 23, navy));
          out.push(svgLines(405, py, p.lines, 25, 650, textColor, 31));
          py += p.lines.length * 31;
        });
        var chipH = Math.max(62, group.destinationLines.length * 28 + 20);
        var chipY = groupY + (group.height - chipH) / 2;
        out.push('<line x1="' + (L.dividerX + 4) + '" y1="' + (groupY + 5) + '" x2="' + (L.dividerX + 4) + '" y2="' + (groupY + group.height - 5) + '" stroke="#78828D" stroke-width="3"/>');
        out.push('<rect x="' + L.destinationX + '" y="' + chipY + '" width="' + L.destinationWidth + '" height="' + chipH + '" rx="13" fill="#E8EEF4" stroke="#D6DEE6" stroke-width="1"/>');
        out.push(pinIcon(L.destinationX + 13, chipY + (chipH - 44) / 2, red));
        var dSize = 21, dLine = 26, dStart = chipY + chipH / 2 - ((group.destinationLines.length - 1) * dLine) / 2 + 8;
        out.push(svgLines(L.destinationX + 58 + (L.destinationWidth > 280 ? 0 : 0), dStart, group.destinationLines, dSize, 700, group.destination === 'DESTINO NÃO INFORMADO' ? theme.missingDestination : '#1D2B3B', dLine));
        groupY += group.height + 10;
      });
      y += h + (rowIndex < L.rows.length - 1 || L.pendingH ? 12 : 0);
    });

    if (L.pendingLines.length) {
      y += 12;
      out.push('<rect x="24" y="' + (y + 2) + '" width="' + (side - 48) + '" height="' + (L.pendingH - 10) + '" rx="16" fill="#FFF5E5" stroke="#E9C98D" stroke-width="2"/>');
      out.push(svgText(48, y + 32, 'PENDENTE DE IDENTIFICAÇÃO DE VEÍCULO', 21, 800, '#80520C'));
      out.push(svgLines(48, y + 62, L.pendingLines, 19, 600, '#80520C', 27));
      y += L.pendingH;
    }

    /* Rodapé no mesmo eixo visual do cabeçalho. */
    var footerY = side - L.footerH - 24;
    out.push('<rect x="24" y="' + footerY + '" width="' + (side - 48) + '" height="' + L.footerH + '" rx="18" fill="' + navy + '"/>');
    out.push('<path d="M24 ' + footerY + ' H78 L24 ' + (footerY + L.footerH) + ' Z M' + (side - 78) + ' ' + footerY + ' H' + (side - 24) + ' V' + (footerY + L.footerH) + ' Z" fill="' + red + '"/>');
    out.push('<circle cx="' + (side / 2 - 340) + '" cy="' + (footerY + 45) + '" r="23" fill="none" stroke="#FFFFFF" stroke-width="4"/>');
    out.push(svgText(side / 2 - 340, footerY + 54, 'i', 29, 800, '#FFFFFF', 'middle'));
    out.push(svgText(side / 2 + 35, footerY + 55, data.footer, 25, 700, '#FFFFFF', 'middle'));
    out.push('</svg>');
    return { svg: out.join(''), width: side, height: side, layout: L };
  }

  function svgToCanvas(data) {
    return new Promise(function (resolve, reject) {
      var model;
      try { model = createSVG(data); } catch (e) { reject(e); return; }
      if (!root.document || !root.URL || !root.Blob) { reject(new Error('A exportação exige um navegador compatível.')); return; }
      var blob = new Blob([model.svg], { type: 'image/svg+xml;charset=utf-8' });
      var url = URL.createObjectURL(blob), img = new Image();
      img.onload = function () {
        try {
          var canvas = root.document.createElement('canvas'); canvas.width = model.width; canvas.height = model.height;
          var ctx = canvas.getContext('2d'); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(img, 0, 0);
          URL.revokeObjectURL(url); resolve(canvas);
        } catch (e) { URL.revokeObjectURL(url); reject(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Não foi possível renderizar o modelo SVG.')); };
      img.src = url;
    });
  }
  function canvasBlob(canvas, mime, quality) {
    return new Promise(function (resolve, reject) {
      if (canvas.toBlob) canvas.toBlob(function (b) { b ? resolve(b) : reject(new Error('O navegador não conseguiu exportar o arquivo.')); }, mime, quality);
      else reject(new Error('Este navegador não oferece exportação de imagem compatível.'));
    });
  }
  function renderBlob(data) { return svgToCanvas(data).then(function (canvas) { return canvasBlob(canvas, 'image/png'); }); }

  function concatBytes(parts) {
    var total = parts.reduce(function (n, p) { return n + p.length; }, 0), out = new Uint8Array(total), at = 0;
    parts.forEach(function (p) { out.set(p, at); at += p.length; }); return out;
  }
  function encode(s) { return new TextEncoder().encode(s); }
  function makePdf(jpegBytes, width, height) {
    var page = 595.28, content = 'q\n' + page + ' 0 0 ' + page + ' 0 0 cm\n/Im0 Do\nQ';
    var objects = [];
    objects[1] = [encode('<< /Type /Catalog /Pages 2 0 R >>')];
    objects[2] = [encode('<< /Type /Pages /Kids [3 0 R] /Count 1 >>')];
    objects[3] = [encode('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + page + ' ' + page + '] /Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>')];
    objects[4] = [encode('<< /Length ' + encode(content).length + ' >>\nstream\n'), encode(content), encode('\nendstream')];
    objects[5] = [encode('<< /Type /XObject /Subtype /Image /Width ' + width + ' /Height ' + height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpegBytes.length + ' >>\nstream\n'), jpegBytes, encode('\nendstream')];
    var chunks = [encode('%PDF-1.4\n%VOPS\n')], offsets = [0], cursor = chunks[0].length;
    for (var i = 1; i <= 5; i++) {
      offsets[i] = cursor;
      var head = encode(i + ' 0 obj\n'), tail = encode('\nendobj\n');
      chunks.push(head); cursor += head.length;
      objects[i].forEach(function (p) { chunks.push(p); cursor += p.length; });
      chunks.push(tail); cursor += tail.length;
    }
    var xrefAt = cursor, xref = 'xref\n0 6\n0000000000 65535 f \n';
    for (var j = 1; j <= 5; j++) xref += String(offsets[j]).padStart(10, '0') + ' 00000 n \n';
    var trailer = 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xrefAt + '\n%%EOF';
    chunks.push(encode(xref + trailer));
    return new Blob([concatBytes(chunks)], { type: 'application/pdf' });
  }
  function renderPdfBlob(data) {
    return svgToCanvas(data).then(function (canvas) {
      return canvasBlob(canvas, 'image/jpeg', 0.96).then(function (jpg) { return jpg.arrayBuffer(); }).then(function (buffer) { return makePdf(new Uint8Array(buffer), canvas.width, canvas.height); });
    });
  }

  var api = {
    version: '2.0',
    formatTime: formatTime, aircraftLine: aircraftLine, destinationGroups: destinationGroups,
    fromVehicles: fromVehicles, parseManual: parseManual, validationErrors: validationErrors,
    resolveBranding: resolveBranding, createSVG: createSVG, layoutFor: layoutFor,
    renderBlob: renderBlob, renderPdfBlob: renderPdfBlob, makePdf: makePdf
  };
  root.VOPSDesembarqueImagem = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
