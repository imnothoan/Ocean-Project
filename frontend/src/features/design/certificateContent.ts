import { tr } from '../../i18n/messages';

export type CertificateInfo = { title: string; name: string; event: string; date: string; id: string };

const html = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function certificateHtml({ title, name, event, date, id }: CertificateInfo) {
  return (
    '<!doctype html><html><head><meta charset="utf-8"><title>' + html(title) + '</title><style>' +
    '@page{size:A4;margin:0}body{margin:0;font:16px system-ui,sans-serif;color:#123041;text-align:center}' +
    '.frame{margin:28px;padding:48px 32px;border:3px solid #43c4d6;border-radius:18px;min-height:700px}' +
    '.brand{letter-spacing:4px;font-weight:700;color:#73787d}.rule{width:120px;height:1px;background:#bcd;margin:14px auto 28px}' +
    'h1{margin:0;font-size:22px;color:#73787d;letter-spacing:3px}h2{margin:6px 0 40px;font-size:24px;color:#0186a8}' +
    '.name{font-size:40px;font-weight:700;color:#0186a8;margin:8px 0 32px}.muted{color:#73787d}.event{font-weight:700;color:#0186a8;font-size:20px}' +
    '.id{margin-top:60px;font-weight:700;color:#0186a8}</style></head><body><div class="frame">' +
    '<div class="brand">OCEAN CARE</div><div class="rule"></div><h1>' + html(tr('CERTIFICATE')) + '</h1><h2>' +
    html(tr('OF COMMUNITY CONTRIBUTION')) + '</h2><div class="muted">' + html(tr('Presented to')) +
    '</div><div class="name">' + html(name) + '</div><div class="muted">' + html(tr('For valuable contribution to')) +
    '</div><div class="event">' + html(event) + '</div><p class="muted">' + html(date) + '</p><div class="id">' +
    html(id) + '</div></div></body></html>'
  );
}
