var SEATS = 20;
var SHEET_NAME = 'Registrations';
var HEADER = ['timestamp', 'name', 'email', 'notes', 'paid'];

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADER);
    sh.setFrozenRows(1);
  }
  return sh;
}

function doPost(e) {
  try {
    var d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var name = String(d.name || '').slice(0, 60).trim();
    var email = String(d.email || '').slice(0, 120).trim();
    var notes = String(d.notes || '').slice(0, 400).trim();
    if (!name || !email) return json_({ ok: false, error: 'missing name/email' });
    sheet_().appendRow([new Date(), name, email, notes, '']);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function listData_() {
  var values = sheet_().getDataRange().getValues();
  var header = (values.shift() || []).map(function (h) { return String(h).trim().toLowerCase(); });
  var iName = header.indexOf('name');
  var iPaid = header.indexOf('paid');
  if (iName === -1) iName = 1;
  var players = [];
  values.forEach(function (r) {
    var name = String(r[iName] || '').trim();
    if (!name) return;
    var pc = iPaid === -1 ? '' : r[iPaid];
    var paid = pc === true || /^(yes|true|paid|y|x|1|✓|✔)$/i.test(String(pc).trim());
    players.push({ name: name, paid: paid });
  });
  return { ok: true, seats: SEATS, count: players.length, players: players };
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  var out = listData_();
  var cb = String(p.callback || '');
  if (cb && /^[A-Za-z_$][A-Za-z0-9_$.]*$/.test(cb)) {
    return ContentService.createTextOutput(cb + '(' + JSON.stringify(out) + ')')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return json_(out);
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}
