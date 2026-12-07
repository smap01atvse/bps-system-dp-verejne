export type MailContext = {
    plantId: string;
    plantName: string;
    timeZone: string;
    occurredAt: string;
    sourceId: string;
    summary: string;
};
const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
export function publicAppUrl(value: string | undefined, production = false) { if (!value) {
    if (production)
        throw new Error('MAIL_CONFIG_INVALID:APP_PUBLIC_URL');
    return undefined;
} try {
    const u = new URL(value);
    if (u.username || u.password || u.search || u.hash || u.pathname !== '/' || (u.protocol !== 'https:' && !(u.protocol === 'http:' && !production && ['localhost', '127.0.0.1'].includes(u.hostname))))
        throw Error();
    return u.origin + '/';
}
catch {
    throw new Error('MAIL_CONFIG_INVALID:APP_PUBLIC_URL');
} }
export function mailTemplate(mail: {
    kind: string;
    eventId: string;
    context?: MailContext;
}, baseUrl?: string) { const title = mail.kind === 'MAJOR_FAULT' ? 'Závažná závada' : 'Odeslána servisní inspekce', c = mail.context; let link: string | undefined; if (baseUrl && c) {
    const u = new URL(baseUrl);
    u.searchParams.set('plantId', c.plantId);
    u.searchParams.set(mail.kind === 'MAJOR_FAULT' ? 'reportId' : 'serviceInspectionId', c.sourceId);
    link = u.toString();
} const lines = c ? [`BPS: ${c.plantName}`, `${mail.kind === 'MAJOR_FAULT' ? 'Report' : 'Servisní inspekce'}: ${c.sourceId}`, `Čas události: ${new Date(c.occurredAt).toLocaleString('cs-CZ', { timeZone: c.timeZone })}`, c.summary] : [`Událost: ${mail.eventId}`]; return { subject: `BPS – ${title}${c ? ' – ' + c.plantName.replace(/[\r\n]/g, ' ') : ''}`, html: `<!doctype html><html lang="cs"><body style="font-family:Arial,sans-serif;color:#004b87"><h1 style="font-size:22px">${escape(title)}</h1>${lines.map(s => `<p>${escape(s)}</p>`).join('')}${link ? `<p><a href="${escape(link)}">Otevřít v aplikaci BPS</a></p>` : ''}<p style="color:#777">Podrobnosti jsou dostupné po přihlášení podle vašich aktuálních oprávnění.</p></body></html>`, text: [title, ...lines, link ?? '', 'Podrobnosti jsou dostupné po přihlášení podle vašich aktuálních oprávnění.'].filter(Boolean).join('\n') }; }
