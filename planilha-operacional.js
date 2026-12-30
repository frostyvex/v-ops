/* V-OPS 4.35.1 · Geração determinística de linhas TSV para a planilha operacional.
   Cada registro contém sempre 14 campos e 13 TABs. Campos internos não podem criar
   colunas/linhas extras. O módulo não acessa dados externos nem altera o voo. */
(function (root) {
  'use strict';

  var COLUMNS = [
    'ATENDIMENTO', 'DATA', 'UNIDADE', 'AERONAVE', 'MODELO', 'CIA. AÉREA',
    'TROCA', 'HORÁRIO DO VOO', 'CHECK-IN', 'DECOLAGEM', 'NO SHOW', 'MATERIAL',
    'PREPOSTO', 'OBSERVAÇÃO'
  ];

  function cleanCell(value) {
    return String(value == null ? '' : value)
      .replace(/\r\n?|\n/g, ' ')
      .replace(/\t/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  function exportCell(value) {
    var s = cleanCell(value);
    return /^(?:-|—|–)$/u.test(s) ? '' : s;
  }

  function firstExportValue() {
    for (var i = 0; i < arguments.length; i++) {
      var s = exportCell(arguments[i]);
      if (s) return s;
    }
    return '';
  }

  function validDateParts(y, m, d) {
    if (y < 1900 || y > 9999 || m < 1 || m > 12 || d < 1 || d > 31) return false;
    var dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }

  function dateBR(value) {
    var s = cleanCell(value), m;
    if ((m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s))) {
      var d = +m[1], mo = +m[2], y = +m[3];
      return validDateParts(y, mo, d) ? s : '';
    }
    if ((m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s))) {
      var yy = +m[1], mm = +m[2], dd = +m[3];
      return validDateParts(yy, mm, dd) ? String(dd).padStart(2, '0') + '/' + String(mm).padStart(2, '0') + '/' + yy : '';
    }
    return '';
  }

  function time24(value) {
    // Compatível com a normalização já usada pelo StatusDeVoo: entradas 07h30/07H30
    // são aceitas, mas a saída é sempre 07:30. AM/PM também é convertido para 24 horas.
    var s = cleanCell(value), m = /^(\d{1,2})\s*[:hH]\s*(\d{2})(?:\s*([AP])\.?M\.?)?$/i.exec(s);
    if (!m) return '';
    var h = +m[1], min = +m[2], ap = (m[3] || '').toUpperCase();
    if (ap) { if (h < 1 || h > 12) return ''; h = (h % 12) + (ap === 'P' ? 12 : 0); }
    if (h > 23 || min > 59) return '';
    return String(h).padStart(2, '0') + ':' + String(min).padStart(2, '0');
  }

  function trocaNNxNN(value) {
    var s = cleanCell(value), m = /^(\d{1,2})\s*x\s*(\d{1,2})$/i.exec(s);
    if (!m) return '';
    var a = +m[1], b = +m[2];
    if (a > 99 || b > 99) return '';
    return String(a).padStart(2, '0') + 'x' + String(b).padStart(2, '0');
  }

  function buildRecord(record, options) {
    record = record && typeof record === 'object' ? record : {};
    options = options || {};
    var m = record.m && typeof record.m === 'object' ? record.m : {};
    var man = record.man && typeof record.man === 'object' ? record.man : {};
    var prefix = exportCell(m.prefix).toUpperCase();
    var ac = options.aircraftCatalog || {};
    var un = options.unitCatalog || {};
    var aircraft = ac[prefix];
    var modelFromCatalog = Array.isArray(aircraft) ? aircraft[0] : (aircraft && aircraft.modelo);
    var companyFromCatalog = Array.isArray(aircraft) ? aircraft[1] : (aircraft && aircraft.cia);
    var unitRaw = exportCell(m.unit);
    var unitInfo = un[unitRaw];
    var unit = unitRaw === 'BAC' && Array.isArray(unitInfo) ? cleanCell(unitInfo[1]) : unitRaw;
    var noShow = man.ns && typeof man.ns.on === 'boolean' ? man.ns.on : null;
    var material = man.rt && typeof man.rt.on === 'boolean' ? man.rt.on : null;
    var trocaRaw = cleanCell(man.troca);
    var values = [
      exportCell(m.atend),
      dateBR(m.date),
      unit,
      prefix,
      firstExportValue(m.nmod, modelFromCatalog),
      firstExportValue(m.cia, m.ncia, companyFromCatalog).split(/\s+/)[0] || '',
      trocaNNxNN(trocaRaw),
      time24(m.etd),
      time24(man.ci),
      time24(record.op21 && record.op21.depReal),
      noShow == null ? '' : (noShow ? 'Sim' : 'Não'),
      material == null ? '' : (material ? 'Sim' : 'Não'),
      firstExportValue(record.opPlanilhaPreposto, options.preposto),
      (record.opPlanilhaObsOn === false ? '' : exportCell(record.opPlanilhaObs || ''))
    ];

    var warnings = [];
    // Edições manuais exclusivas da exportação: não reescrevem os dados operacionais originais.
    // Os índices seguem exatamente a ordem oficial das 14 colunas.
    var overrides = record.opPlanilhaOverrides && typeof record.opPlanilhaOverrides === 'object'
      ? record.opPlanilhaOverrides : {};
    Object.keys(overrides).forEach(function (key) {
      var index = /^\d+$/.test(key) ? Number(key) : -1;
      if (index < 0 || index > 13) return;
      var raw = exportCell(overrides[key]);
      var value = raw;
      if (index === 1 && raw) {
        value = dateBR(raw);
        if (!value) warnings.push('DATA editada fora do padrão DD/MM/AAAA; campo exportado vazio');
      } else if (index === 6 && raw) {
        value = trocaNNxNN(raw);
        if (!value) warnings.push('TROCA editada fora do padrão NNxNN; campo exportado vazio');
      } else if ((index === 7 || index === 8 || index === 9) && raw) {
        value = time24(raw);
        if (!value) warnings.push(COLUMNS[index] + ' editado fora do padrão HH:MM; campo exportado vazio');
      } else if (index === 10 || index === 11) {
        var choice = raw.toLocaleLowerCase('pt-BR');
        value = choice === 'sim' ? 'Sim' : (choice === 'não' || choice === 'nao' ? 'Não' : '');
        if (raw && !value) warnings.push(COLUMNS[index] + ' deve ser Sim ou Não; campo exportado vazio');
      }
      values[index] = value;
    });
    // A observação tem controle próprio Sim/Não; desligada, permanece vazia na 14ª coluna.
    if (Object.prototype.hasOwnProperty.call(overrides, '13')) values[13] = exportCell(overrides['13']);
    else if (record.opPlanilhaObsOn === false) values[13] = '';
    var required = [
      [0, 'ATENDIMENTO'], [1, 'DATA'], [2, 'UNIDADE'], [3, 'AERONAVE'],
      [4, 'MODELO'], [5, 'CIA. AÉREA'], [6, 'TROCA'], [7, 'HORÁRIO DO VOO'],
      [8, 'CHECK-IN'], [9, 'DECOLAGEM'], [12, 'PREPOSTO']
    ];
    required.forEach(function (pair) {
      if (!values[pair[0]]) warnings.push(pair[1] + ' sem informação válida');
    });
    if (trocaRaw && !values[6]) warnings.push('TROCA fora do padrão NNxNN; campo exportado vazio');
    if (!man.ns || typeof man.ns.on !== 'boolean') warnings.push('NO SHOW sem confirmação; campo exportado vazio');
    if (!man.rt || typeof man.rt.on !== 'boolean') warnings.push('MATERIAL sem confirmação; campo exportado vazio');
    if (record.opPlanilhaObsOn === true && !String(record.opPlanilhaObs || '').trim()) warnings.push('OBSERVAÇÃO marcada Sim sem texto; campo exportado vazio');
    if (!record.opPlanilhaPreposto && !Object.prototype.hasOwnProperty.call(overrides, '12') && options.preposto) warnings.push('PREPOSTO não estava salvo neste atendimento; foi utilizado o perfil atual');

    return { columns: COLUMNS.slice(), values: values, warnings: warnings, validFieldCount: values.length };
  }

  function buildRows(records, options) {
    return (Array.isArray(records) ? records : []).map(function (record) {
      return buildRecord(record, options);
    });
  }

  function rowToTSV(row) {
    var values = row && Array.isArray(row.values) ? row.values : [];
    var exact = COLUMNS.map(function (_, i) { return cleanCell(values[i] == null ? '' : values[i]); });
    return exact.join('\t');
  }

  function toTSV(rows) {
    return (Array.isArray(rows) ? rows : []).map(rowToTSV).join('\n');
  }

  function validateTSV(text, expectedRows) {
    var source = String(text == null ? '' : text);
    var lines = source === '' ? [] : source.split('\n');
    var errors = [];
    var perLine = lines.map(function (line, rowIndex) {
      var fields = line.split('\t');
      var rowErrors = [];
      if (!line) rowErrors.push('linha vazia');
      if (fields.length !== 14) rowErrors.push('esperados 14 campos');
      fields.forEach(function (value, index) {
        var cell = String(value == null ? '' : value).trim();
        if (/^(?:undefined|null|NaN|N\/A|- vazio -|— vazio —)$/i.test(cell)) rowErrors.push('placeholder na coluna ' + (index + 1));
        if (index === 1 && cell && dateBR(cell) !== cell) rowErrors.push('DATA inválida');
        if ((index === 7 || index === 8 || index === 9) && cell && time24(cell) !== cell) rowErrors.push('horário inválido na coluna ' + (index + 1));
        if (index === 6 && cell && trocaNNxNN(cell) !== cell) rowErrors.push('TROCA inválida');
        if ((index === 10 || index === 11) && cell && cell !== 'Sim' && cell !== 'Não') rowErrors.push('resposta inválida na coluna ' + (index + 1));
      });
      rowErrors.forEach(function (error) { errors.push('Linha ' + (rowIndex + 1) + ': ' + error); });
      return { tabs: (line.match(/\t/g) || []).length, fields: fields.length, errors: rowErrors };
    });
    if (expectedRows != null && perLine.length !== expectedRows) errors.push('Esperadas ' + expectedRows + ' linhas; recebidas ' + perLine.length + '.');
    perLine.forEach(function (line, index) {
      if (line.tabs !== 13 && line.errors.indexOf('esperados 14 campos') < 0) errors.push('Linha ' + (index + 1) + ': esperados 13 TABs.');
    });
    return {
      ok: errors.length === 0 && perLine.every(function (line) { return line.tabs === 13 && line.fields === 14; }),
      rowCount: lines.length,
      perLine: perLine,
      errors: errors,
      warnings: []
    };
  }

  var api = {
    columns: COLUMNS.slice(),
    buildRecord: buildRecord,
    buildRows: buildRows,
    rowToTSV: rowToTSV,
    toTSV: toTSV,
    validateTSV: validateTSV,
    dateBR: dateBR,
    time24: time24,
    trocaNNxNN: trocaNNxNN
  };
  root.VOPSPlanilhaOperacional = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));


