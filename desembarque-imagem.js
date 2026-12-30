/* V-OPS 4.32.0 · Gerador visual de desembarque MODEC.
   Renderização determinística em Canvas; nenhum texto da imagem é gerado por IA. */
(function (root) {
  'use strict';

  function text(value) { return String(value == null ? '' : value).replace(/\s+/g, ' ').trim(); }
  function key(value) {
    return text(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
  }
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
      return {
        number: text(v.number) || 'SEM NÚMERO',
        groups: destinationGroups(passengers)
      };
    }).filter(function (v) { return v.groups.length > 0; });
    return {
      company: text(input.company) || 'MODEC',
      branding: input.branding && typeof input.branding === 'object' ? input.branding : {},
      prefix: text(input.prefix).toUpperCase(),
      arrivalTime: time,
      aircraftLine: aircraftLine(input.prefix, time),
      vehicles: vehicles,
      pendingPassengers: (input.pendingPassengers || []).map(text).filter(Boolean),
      preposto: text(input.preposto),
      footer: text(input.preposto) ? 'Desembarque realizado pelo preposto ' + text(input.preposto) + '.' : 'Desembarque realizado corretamente.'
    };
  }

  function parseManual(report, context) {
    context = context || {};
    var lines = String(report || '').replace(/\r/g, '').split('\n');
    var rawPrefix = '', rawTime = '', aircraftText = '';
    lines.forEach(function (line) {
      if (!aircraftText && /\baeronave\b/i.test(line)) aircraftText = text(line.replace(/^[\s🛩🚁]+/u, ''));
    });
    var prefixMatch = (aircraftText || String(report || '')).match(/\b([A-Z]{2}-[A-Z]{3})\b/i);
    rawPrefix = prefixMatch ? prefixMatch[1].toUpperCase() : text(context.prefix).toUpperCase();
    var timeMatch = (aircraftText || String(report || '')).match(/\b(\d{1,2})\s*[hH:]\s*(\d{2})\b/);
    rawTime = timeMatch ? timeMatch[1] + ':' + timeMatch[2] : context.arrivalTime;
    var time = formatTime(rawTime);
    var vehicles = [], current = null, waiting = [];

    function flush(destination) {
      if (!waiting.length || !current) { waiting = []; return; }
      waiting.forEach(function (p) {
        p.destination = text(destination);
      });
      current.passengers = current.passengers.concat(waiting);
      waiting = [];
    }
    function ensureCar(number) {
      if (current) flush('');
      current = { number: text(number) || 'SEM NÚMERO', passengers: [] };
      vehicles.push(current);
    }

    lines.forEach(function (line) {
      var s = text(line);
      if (!s) return;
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
      /* Formato tabular alternativo: Nome completo | Destino. */
      var pair = s.match(/^(.{5,}?)\s*\|\s*(.{3,})$/);
      if (pair && !/^(passageiro|nome)\s*\|/i.test(s)) {
        if (!current) ensureCar('SEM NÚMERO');
        flush('');
        current.passengers.push({ name: text(pair[1]), destination: text(pair[2]), status: '' });
      }
    });
    if (current) flush('');
    var data = fromVehicles({
      prefix: rawPrefix,
      arrivalTime: time,
      vehicles: vehicles,
      preposto: context.preposto,
      company: context.company,
      branding: context.branding
    });
    return { ok: !!data.aircraftLine && data.vehicles.length > 0, data: data, errors: validationErrors(data) };
  }

  function validationErrors(data) {
    var errors = [];
    if (!data || !data.prefix) errors.push('Informe ou identifique a matrícula da aeronave.');
    if (!data || !data.arrivalTime) errors.push('Informe ou identifique o horário de pouso no formato HH:MM.');
    if (!data || !data.vehicles || !data.vehicles.length) errors.push('Nenhum veículo com passageiros foi identificado.');
    return errors;
  }

  function roundRect(ctx, x, y, w, h, r, fill, stroke, lineWidth) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth || 1; ctx.stroke(); }
  }
  function wrap(ctx, value, maxWidth) {
    var words = text(value).split(' '), lines = [], line = '';
    words.forEach(function (word) {
      var test = line ? line + ' ' + word : word;
      if (line && ctx.measureText(test).width > maxWidth) { lines.push(line); line = word; }
      else line = test;
    });
    if (line) lines.push(line);
    return lines.length ? lines : [''];
  }
  function measureGroups(ctx, vehicle, passengerWidth, destinationWidth) {
    ctx.font = '600 24px Arial, sans-serif';
    return (vehicle.groups || []).map(function (g) {
      var nameLines = [];
      g.passengers.forEach(function (p) {
        var lines = wrap(ctx, p.name, passengerWidth - 28);
        if (p.status) lines[lines.length - 1] += ' · ' + p.status;
        nameLines.push(lines);
      });
      var count = nameLines.reduce(function (sum, lines) { return sum + lines.length; }, 0);
      var destination = g.destination || 'DESTINO NÃO INFORMADO';
      ctx.font = '600 21px Arial, sans-serif';
      var destinationLines = wrap(ctx, destination, destinationWidth - 28);
      var height = Math.max(62, count * 34 + 18, destinationLines.length * 26 + 30);
      return { destination: destination, nameLines: nameLines, destinationLines: destinationLines, height: height };
    });
  }
  function drawHelicopter(ctx, x, y, color) {
    ctx.save(); ctx.strokeStyle = color || '#06213D'; ctx.fillStyle = color || '#06213D'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x + 6, y + 18); ctx.lineTo(x + 76, y + 18); ctx.moveTo(x + 42, y + 18); ctx.lineTo(x + 42, y + 4); ctx.moveTo(x + 17, y + 4); ctx.lineTo(x + 67, y + 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 23, y + 34); ctx.quadraticCurveTo(x + 25, y + 17, x + 48, y + 18); ctx.quadraticCurveTo(x + 65, y + 18, x + 67, y + 34); ctx.lineTo(x + 23, y + 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 67, y + 26); ctx.lineTo(x + 91, y + 22); ctx.lineTo(x + 95, y + 10); ctx.moveTo(x + 91, y + 22); ctx.lineTo(x + 101, y + 22); ctx.moveTo(x + 28, y + 39); ctx.lineTo(x + 22, y + 45); ctx.moveTo(x + 22, y + 45); ctx.lineTo(x + 71, y + 45); ctx.moveTo(x + 60, y + 39); ctx.lineTo(x + 66, y + 45); ctx.stroke();
    ctx.restore();
  }
  function drawCar(ctx, x, y, w, h) {
    ctx.save(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x + w * .18, y + h * .49); ctx.lineTo(x + w * .25, y + h * .31); ctx.lineTo(x + w * .73, y + h * .31); ctx.lineTo(x + w * .83, y + h * .49); ctx.lineTo(x + w * .86, y + h * .65); ctx.lineTo(x + w * .14, y + h * .65); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w * .33, y + h * .34); ctx.lineTo(x + w * .29, y + h * .48); ctx.moveTo(x + w * .67, y + h * .34); ctx.lineTo(x + w * .72, y + h * .48); ctx.moveTo(x + w * .14, y + h * .55); ctx.lineTo(x + w * .86, y + h * .55); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + w * .28, y + h * .66, 5, 0, Math.PI * 2); ctx.arc(x + w * .72, y + h * .66, 5, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.restore();
  }
  function resolveBranding(data) {
    var source = data && data.branding && typeof data.branding === 'object' ? data.branding : {};
    function color(value, fallback) { return /^#[0-9a-f]{6}$/i.test(String(value || '')) ? String(value) : fallback; }
    var company = text(source.companyName) || text(data && data.company) || 'MODEC';
    return {
      companyName: company,
      logoText: text(source.logoText) || company,
      primary: color(source.primary, '#06213D'),
      accent: color(source.accent, '#D92735'),
      background: color(source.background, '#F2F4F7'),
      surface: color(source.surface, '#FFFFFF'),
      border: color(source.border, '#D5DCE5'),
      divider: color(source.divider, '#E3E8EE'),
      secondarySurface: color(source.secondarySurface, '#EEF2F6'),
      text: color(source.text, '#182536'),
      muted: color(source.muted, '#556477'),
      lightText: color(source.lightText, '#DCE5EF'),
      secondaryText: color(source.secondaryText, '#26384B'),
      pendingBackground: color(source.pendingBackground, '#FFF7E8'),
      pendingBorder: color(source.pendingBorder, '#E9C98D'),
      pendingText: color(source.pendingText, '#80520C'),
      missingDestination: color(source.missingDestination, '#A32635')
    };
  }

  function createCanvas(data) {
    var errors = validationErrors(data);
    if (errors.length) throw new Error(errors.join(' '));
    var theme = resolveBranding(data);
    var BASE = 1600, margin = 80, headerH = 242, flightH = 116, sectionH = 72, tableH = 54, footerH = 106;
    var width = BASE, layout, side = BASE;
    /* Recalcula a largura e quebras até a altura caber num canvas quadrado. */
    for (var attempt = 0; attempt < 8; attempt++) {
      var contentW = side - margin * 2;
      var tile = 144, tileGap = 24, detailW = contentW - tile - tileGap;
      var passengerW = Math.floor(detailW * .57), destinationW = detailW - passengerW - 28;
      var temp = root.document.createElement('canvas').getContext('2d');
      var rows = data.vehicles.map(function (v) {
        var groups = measureGroups(temp, v, passengerW, destinationW - 14);
        var innerH = groups.reduce(function (sum, g) { return sum + g.height; }, 0) + 16;
        return { vehicle: v, groups: groups, height: Math.max(tile + 28, innerH + 18) };
      });
      var pendingLines = [];
      if (data.pendingPassengers && data.pendingPassengers.length) {
        temp.font = '600 20px Arial, sans-serif';
        pendingLines = wrap(temp, data.pendingPassengers.join('  ·  '), contentW - 48);
      }
      var pendingH = pendingLines.length ? 96 + (pendingLines.length - 1) * 29 : 0;
      var total = margin + headerH + 20 + flightH + 24 + sectionH + 8 + tableH + rows.reduce(function (sum, r) { return sum + r.height + 16; }, 0) + pendingH + footerH + margin;
      layout = { rows: rows, contentW: contentW, passengerW: passengerW, destinationW: destinationW, tile: tile, total: total, pendingH: pendingH, pendingLines: pendingLines };
      if (total <= side) break;
      side = Math.ceil(total / 100) * 100;
    }
    side = Math.max(BASE, Math.ceil(layout.total / 100) * 100);
    var canvas = root.document.createElement('canvas');
    canvas.width = side; canvas.height = side;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = theme.background; ctx.fillRect(0, 0, side, side);
    var x = margin, w = side - margin * 2, y = margin;

    /* Cabeçalho institucional MODEC. Sem faixa/barra saindo do helicóptero. */
    roundRect(ctx, x, y, w, headerH, 28, theme.primary);
    ctx.fillStyle = theme.surface; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 48px Arial, sans-serif'; ctx.fillText(theme.logoText, side / 2, y + 48);
    ctx.font = '700 64px Arial, sans-serif'; ctx.fillText('DESEMBARQUE', side / 2, y + 132);
    ctx.font = '600 25px Arial, sans-serif'; ctx.fillStyle = theme.lightText; ctx.fillText('RETORNO DE OPERAÇÃO', side / 2, y + 192);
    ctx.fillStyle = theme.accent; ctx.fillRect(x + 36, y + headerH - 9, w - 72, 5);
    y += headerH + 20;

    /* Faixa da aeronave: uma única mensagem em toda a largura disponível. */
    roundRect(ctx, x, y, w, flightH, 20, theme.surface, theme.border, 2);
    drawHelicopter(ctx, x + 28, y + 32, theme.primary);
    ctx.fillStyle = theme.primary; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = '700 25px Arial, sans-serif'; ctx.fillText('RETORNO DA AERONAVE', x + 150, y + 35);
    ctx.font = '600 27px Arial, sans-serif';
    var aircraftLines = wrap(ctx, data.aircraftLine, w - 190);
    var textY = y + (aircraftLines.length > 1 ? 76 : 82) - ((aircraftLines.length - 1) * 15);
    aircraftLines.slice(0, 2).forEach(function (line, i) { ctx.fillText(line, x + 150, textY + i * 32); });
    y += flightH + 24;

    roundRect(ctx, x, y, w, sectionH, 16, theme.primary);
    ctx.fillStyle = theme.surface; ctx.textAlign = 'left'; ctx.font = '700 30px Arial, sans-serif'; ctx.fillText('INFORMAÇÕES DE DESEMBARQUE', x + 30, y + 36);
    ctx.textAlign = 'right'; ctx.font = '700 20px Arial, sans-serif'; ctx.fillStyle = theme.lightText; ctx.fillText(theme.companyName, x + w - 30, y + 36);
    y += sectionH + 8;

    /* Cabeçalho fixo das duas colunas; todos os carros seguem a mesma grade. */
    var detailX = x + layout.tile + 24;
    ctx.fillStyle = theme.muted; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = '700 19px Arial, sans-serif';
    ctx.fillText('PASSAGEIROS', detailX + 12, y + 25);
    ctx.fillText('DESTINO', detailX + layout.passengerW + 28, y + 25);
    y += tableH;

    layout.rows.forEach(function (row) {
      var cardY = y, cardH = row.height;
      roundRect(ctx, x, cardY, w, cardH, 20, theme.surface, theme.border, 2);
      /* Bloco de identificação: quadrado de tamanho invariável para todos os carros. */
      var tileX = x + 14, tileY = cardY + 14;
      roundRect(ctx, tileX, tileY, layout.tile, layout.tile, 17, theme.primary);
      drawCar(ctx, tileX + 34, tileY + 12, layout.tile - 68, 62);
      ctx.fillStyle = theme.surface; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '700 17px Arial, sans-serif'; ctx.fillText('CARRO', tileX + layout.tile / 2, tileY + 91);
      ctx.font = '700 31px Arial, sans-serif';
      var number = row.vehicle.number === 'SEM NÚMERO' ? '—' : row.vehicle.number;
      ctx.fillText(number, tileX + layout.tile / 2, tileY + 119);

      var passengerX = detailX + 12, destX = detailX + layout.passengerW + 28;
      var passengerColW = layout.passengerW - 18, destColW = layout.destinationW - 14;
      var gy = cardY + 12;
      row.groups.forEach(function (group, gi) {
        if (gi) {
          ctx.strokeStyle = theme.divider; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(passengerX, gy - 7); ctx.lineTo(x + w - 22, gy - 7); ctx.stroke();
        }
        var nameY = gy + 18;
        group.nameLines.forEach(function (lines) {
          lines.forEach(function (line, li) {
            ctx.fillStyle = theme.text; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = li ? '500 21px Arial, sans-serif' : '600 24px Arial, sans-serif';
            ctx.fillText(line, passengerX, nameY + li * 29, passengerColW);
          });
          nameY += lines.length * 34;
        });
        var chipH = Math.max(46, group.height - 16), chipY = gy + Math.max(0, (group.height - chipH) / 2);
        roundRect(ctx, destX, chipY, destColW, chipH, 12, theme.secondarySurface, theme.border, 1);
        ctx.font = group.destination === 'DESTINO NÃO INFORMADO' ? '700 19px Arial, sans-serif' : '600 21px Arial, sans-serif';
        ctx.fillStyle = group.destination === 'DESTINO NÃO INFORMADO' ? theme.missingDestination : theme.secondaryText;
        var dl = group.destinationLines || wrap(ctx, group.destination, destColW - 28);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        dl.forEach(function (line, i) { ctx.fillText(line, destX + destColW / 2, chipY + chipH / 2 + (i - (dl.length - 1) / 2) * 26, destColW - 24); });
        gy += group.height;
      });
      y += cardH + 16;
    });

    if (data.pendingPassengers && data.pendingPassengers.length) {
      roundRect(ctx, x, y, w, layout.pendingH - 12, 16, theme.pendingBackground, theme.pendingBorder, 2);
      ctx.fillStyle = theme.pendingText; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = '700 21px Arial, sans-serif';
      ctx.fillText('PENDENTE DE IDENTIFICAÇÃO DE VEÍCULO', x + 24, y + 27);
      ctx.font = '600 20px Arial, sans-serif';
      (layout.pendingLines || wrap(ctx, data.pendingPassengers.join('  ·  '), w - 48)).forEach(function (part, i) { ctx.fillText(part, x + 24, y + 62 + i * 29); });
      y += layout.pendingH;
    }

    var footerY = side - margin - footerH;
    roundRect(ctx, x, footerY, w, footerH, 20, theme.primary);
    ctx.fillStyle = theme.surface; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '600 25px Arial, sans-serif';
    var footerLines = wrap(ctx, data.footer, w - 100);
    footerLines.slice(0, 2).forEach(function (line, i) { ctx.fillText(line, side / 2, footerY + footerH / 2 + (i - (footerLines.length - 1) / 2) * 31); });
    return canvas;
  }

  function renderBlob(data) {
    var canvas = createCanvas(data);
    return new Promise(function (resolve, reject) {
      if (canvas.toBlob) canvas.toBlob(function (blob) { blob ? resolve(blob) : reject(new Error('O navegador não conseguiu exportar o PNG.')); }, 'image/png');
      else {
        try {
          var raw = atob(canvas.toDataURL('image/png').split(',')[1]), arr = new Uint8Array(raw.length);
          for (var i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
          resolve(new Blob([arr], { type: 'image/png' }));
        } catch (e) { reject(e); }
      }
    });
  }

  var api = {
    version: '1.0',
    formatTime: formatTime,
    aircraftLine: aircraftLine,
    destinationGroups: destinationGroups,
    fromVehicles: fromVehicles,
    parseManual: parseManual,
    validationErrors: validationErrors,
    resolveBranding: resolveBranding,
    createCanvas: createCanvas,
    renderBlob: renderBlob
  };
  root.VOPSDesembarqueImagem = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
