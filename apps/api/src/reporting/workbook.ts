import { deflateRawSync, crc32 } from 'node:zlib';
// A deliberately small OOXML writer for server-generated, data-only .xlsx files.
// No formulas, macros, external relationships, HTML or interpreted user strings.
// XML 1.0 disallows these controls; retain tabs, newlines and carriage returns.
// eslint-disable-next-line no-control-regex
const escape = (v: unknown) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function col(n: number) { let s = ''; for (n++; n; n = Math.floor((n - 1) / 26))
    s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; }
type Sheet = {
    name: string;
    rows: (string | number | null)[][];
    matrix?: boolean;
    merges?: string[];
};
function xml(s: Sheet) { for (const row of s.rows)
    for (const v of row)
        if (typeof v === 'string' && v.length > 32767)
            throw new Error('EXPORT_CELL_TOO_LONG'); const last = Math.max(...s.rows.map(r => r.length), 1); return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:${col(last - 1)}${s.rows.length}"/><sheetViews><sheetView workbookViewId="0"><pane xSplit="${s.matrix ? 2 : 0}" ySplit="${s.matrix ? 2 : 1}" topLeftCell="${s.matrix ? 'C3' : 'A2'}" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="38" customWidth="1"/><col min="2" max="2" width="${s.matrix ? 65 : 30}" customWidth="1"/><col min="3" max="${Math.max(3, last)}" width="24" customWidth="1"/></cols><sheetData>${s.rows.map((row, i) => `<row r="${i + 1}" ht="${Math.min(409.5, Math.max(1, ...row.map(v => String(v ?? '').split('\n').reduce((n, line) => n + Math.max(1, Math.ceil(line.length / 24)), 0))) * 15)}" customHeight="1">${row.map((v, j) => { const ref = col(j) + (i + 1), style = i < (s.matrix ? 2 : 1) ? 1 : 0; return typeof v === 'number' && Number.isFinite(v) ? `<c r="${ref}" s="${style}"><v>${v}</v></c>` : `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${escape(v)}</t></is></c>`; }).join('')}</row>`).join('')}</sheetData>${s.merges?.length ? `<mergeCells count="${s.merges.length}">${s.merges.map(ref => `<mergeCell ref="${ref}"/>`).join('')}</mergeCells>` : ''}<pageMargins left="0.25" right="0.25" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup orientation="landscape" paperSize="9"/></worksheet>`; }
function zip(files: Record<string, string>) { let at = 0; const parts: Buffer[] = [], central: Buffer[] = []; for (const [name, data] of Object.entries(files)) {
    const n = Buffer.from(name), b = Buffer.from(data), packed = deflateRawSync(b), crc = crc32(b), h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50);
    h.writeUInt16LE(20, 4);
    h.writeUInt16LE(8, 8);
    h.writeUInt16LE(33, 12);
    h.writeUInt32LE(crc, 14);
    h.writeUInt32LE(packed.length, 18);
    h.writeUInt32LE(b.length, 22);
    h.writeUInt16LE(n.length, 26);
    parts.push(h, n, packed);
    c.writeUInt32LE(0x02014b50);
    c.writeUInt16LE(20, 4);
    c.writeUInt16LE(20, 6);
    c.writeUInt16LE(8, 10);
    c.writeUInt16LE(33, 14);
    c.writeUInt32LE(crc, 16);
    c.writeUInt32LE(packed.length, 20);
    c.writeUInt32LE(b.length, 24);
    c.writeUInt16LE(n.length, 28);
    c.writeUInt32LE(at, 42);
    central.push(c, n);
    at += h.length + n.length + packed.length;
} const cd = Buffer.concat(central), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50); end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(at, 16); return Buffer.concat([...parts, cd, end]); }
export function xlsx(sheets: Sheet[]) {
    const files: Record<string, string> = {
        '[Content_Types].xml': `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
        '_rels/.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
        'xl/workbook.xml': `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${escape(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><definedNames>${sheets.map((s, i) => `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${escape(s.name.replace(/'/g, "''"))}'!$1:$${s.matrix ? 2 : 1}</definedName>`).join('')}</definedNames></workbook>`,
        'xl/_rels/workbook.xml.rels': `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="styles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
        'xl/styles.xml': '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF004B87"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf fontId="1" fillId="2" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
    };
    sheets.forEach((s, i) => files[`xl/worksheets/sheet${i + 1}.xml`] = xml(s));
    return zip(files);
}
export type ExportRow = {
    occurrenceId: string;
    taskId: string;
    date: string;
    group: string;
    device: string;
    task: string;
    outcome: string;
    value: string;
    unit: string;
    comment: string;
    performer: string;
    reportId: string;
    completedAt: string;
    assessment: string;
    serviceMode: string;
};
export const outcomeLabels: Record<string, string> = { OK: 'Bez závady', MINOR: 'Mírná závada', MAJOR: 'Závažná závada', INFO: 'Informace' };
export function reportWorkbook(meta: {
    plantName: string;
    timeZone: string;
    from: string;
    to: string;
    createdAt: string;
    mode: string;
    filters?: string;
}, rows: ExportRow[], services: (string | number | null)[][]) {
    const sheets: Sheet[] = [{ name: 'Parametry', rows: [['Parametr', 'Hodnota'], ['BPS', meta.plantName], ['Filtry (původní stav / ID zařízení / ID okruhu)',meta.filters??'Bez dalších filtrů'], ['Od', meta.from], ['Do', meta.to], ['Časová zóna', meta.timeZone], ['Export vytvořen UTC', meta.createdAt], ['Rozsah', 'Pouze odeslané reporty; původní stav a hodnocení jsou oddělené.'], ['Prázdné pole', 'Bez rozpisu povinností neznamená neprovedenou kontrolu.']] }];
    if (meta.mode === 'MATRIX') {
        const days: string[] = [];
        for (let at = Date.parse(meta.from); at <= Date.parse(meta.to); at += 86400000)
            days.push(new Date(at).toISOString().slice(0, 10));
        // At most 31 days per sheet for readable monthly pages; preserve all occurrences
        // in date cells with aligned lines and a separate, lossless detail sheet.
        for (let at = 0; at < days.length; at += 31) {
            const ds = days.slice(at, at + 31), head: (string | null)[] = ['ID úkolu', 'Zařízení / Název kontroly'], sub: (string | null)[] = ['', ''];
            const merges: string[] = [];
            ds.forEach((d, i) => { head.push(d, '', ''); sub.push('Status', 'Hodnota', 'Kdo kontroloval'); merges.push(`${col(2 + i * 3)}1:${col(4 + i * 3)}1`); });
            const groups = new Map<string, ExportRow[]>();
            for (const r of rows)
                groups.set(r.taskId, [...(groups.get(r.taskId) ?? []), r]);
            const body = [...groups.values()].sort((a, b) => (a[0]!.device + a[0]!.task).localeCompare(b[0]!.device + b[0]!.task, 'cs')).map(rs => { const row: (string | number | null)[] = [rs[0]!.taskId, rs[0]!.device + ' – ' + rs[0]!.task]; for (const d of ds) {
                const values = rs.filter(r => r.date === d).sort((a, b) => a.completedAt.localeCompare(b.completedAt) || a.occurrenceId.localeCompare(b.occurrenceId));
                row.push(values.map(r => outcomeLabels[r.outcome] ?? r.outcome).join('\n'), values.map(r => [r.value, r.unit, r.comment].filter(Boolean).join(' · ')).join('\n'), values.map(r => r.performer).join('\n'));
            } return row; });
            sheets.push({ name: `Servisní list ${Math.floor(at / 31) + 1}`, matrix: true, rows: [head, sub, ...body], merges });
        }
    }
    sheets.push({ name: 'Kontroly', rows: [['ID výsledku', 'ID kontroly', 'Provozní den', 'Okruh', 'Zařízení', 'Kontrola', 'Původní stav', 'Měření', 'Jednotka', 'Komentář', 'Vykonavatel', 'ID reportu', 'Dokončeno UTC', 'Posouzený stav', 'Typ servisu'], ...rows.map(r => [r.occurrenceId, r.taskId, r.date, r.group, r.device, r.task, outcomeLabels[r.outcome] ?? r.outcome, r.value, r.unit, r.comment, r.performer, r.reportId, r.completedAt, outcomeLabels[r.assessment] ?? r.assessment, r.serviceMode])] });
    sheets.push({ name: 'Servis', rows: [['ID inspekce', 'ID případu', 'Datum UTC', 'Vykonavatel', 'Zařízení', 'Kontrola', 'Typ servisu', 'Opraveno', 'Poznámka'], ...services] });
    return xlsx(sheets);
}
