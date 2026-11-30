/**
 * LOCATRANS · SINCRONIZAÇÃO DA EQUIPE (Google Apps Script)
 * Guarda numa Planilha Google: empresa, cargo e telefone de cada colaborador + empresas novas.
 * Passo a passo no PASSO-A-PASSO.md. Resumo:
 *   1) Planilha nova → Extensões → Apps Script → cole este arquivo inteiro.
 *   2) Configurações do projeto → Propriedades do script → adicione  CHAVE = (uma senha da equipe).
 *   3) Implantar → Nova implantação → App da Web → Executar como: EU · Quem tem acesso: Qualquer pessoa.
 *   4) Copie a URL (termina em /exec) e cole em SYNC_URL no index.html.
 * Você também pode editar a planilha à mão (Colaboradores/Empresas): as mudanças chegam aos celulares.
 */
const ABA_COLAB = 'Colaboradores';
const ABA_EMP = 'Empresas';
const CAB_COLAB = ['chave', 'nome', 'empresa', 'cargo', 'telefone', 'atualizado'];

// Mesma regra do app para comparar nomes: minúsculas, sem acento.
function norm(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function aba(ss, nome, cab) {
  let sh = ss.getSheetByName(nome);
  if (!sh) { sh = ss.insertSheet(nome); sh.appendRow(cab); sh.setFrozenRows(1); }
  return sh;
}

// O app chama aqui (sempre POST). Recebe {key, op:'sync', since, push:[...]} e devolve o que mudou.
function doPost(e) {
  const saida = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  let lock;
  try {
    const b = JSON.parse(e.postData.contents);
    const CHAVE = PropertiesService.getScriptProperties().getProperty('CHAVE');
    if (!CHAVE || b.key !== CHAVE) return saida({ ok: false, err: 'chave' });
    lock = LockService.getScriptLock(); lock.waitLock(20000);

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const col = aba(ss, ABA_COLAB, CAB_COLAB);
    const emp = aba(ss, ABA_EMP, ['empresa']);

    // 1) grava o que o aparelho mandou (vale o mais recente)
    const vals = col.getDataRange().getValues();
    const linha = {}; vals.forEach((r, i) => { if (i > 0 && r[0]) linha[r[0]] = i + 1; });
    const nomesEmp = {}; emp.getDataRange().getValues().forEach((r, i) => { if (i > 0 && r[0]) nomesEmp[norm(r[0])] = 1; });

    (b.push || []).forEach(x => {
      if (x.ce) {
        if (!nomesEmp[norm(x.ce)]) { emp.appendRow([x.ce]); nomesEmp[norm(x.ce)] = 1; }
      } else if (x.k) {
        const novo = [x.k, x.n || '', x.e || '', x.c || '', x.t || '', Number(x.u) || Date.now()];
        const at = linha[x.k];
        if (at) {
          const atual = Number(col.getRange(at, 6).getValue()) || 0;
          if (atual <= novo[5]) col.getRange(at, 1, 1, 6).setValues([novo]);
        } else { col.appendRow(novo); linha[x.k] = col.getLastRow(); }
      }
    });

    // 2) devolve o que mudou desde a última sincronização deste aparelho (com 5 s de folga)
    const desde = (Number(b.since) || 0) - 5000;
    const pm = col.getDataRange().getValues().slice(1)
      .filter(r => r[0] && (Number(r[5]) || 0) > desde)
      .map(r => ({ k: r[0], n: r[1], e: r[2], c: r[3], t: String(r[4] || ''), u: Number(r[5]) || 0 }));
    const ce = emp.getDataRange().getValues().slice(1).map(r => r[0]).filter(Boolean);
    return saida({ ok: true, pm: pm, ce: ce, now: Date.now() });
  } catch (err) {
    return saida({ ok: false, err: String(err) });
  } finally {
    if (lock) lock.releaseLock();
  }
}

// Quando VOCÊ edita a planilha à mão: carimba a hora e cria a chave sozinha a partir do nome.
function onEdit(e) {
  const sh = e.range.getSheet();
  if (sh.getName() !== ABA_COLAB || e.range.getRow() < 2 || e.range.getColumn() > 5) return;
  const r = e.range.getRow();
  const nome = sh.getRange(r, 2).getValue();
  if (!sh.getRange(r, 1).getValue() && nome) sh.getRange(r, 1).setValue(norm(nome));
  sh.getRange(r, 6).setValue(Date.now());
}
