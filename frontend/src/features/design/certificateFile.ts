import { certificateHtml, type CertificateInfo } from './certificateContent';

// Web: open the print dialog on a hidden frame so the member can save the certificate as a PDF.
export async function downloadCertificate(info: CertificateInfo) {
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none';
  await new Promise<void>((resolve) => {
    frame.onload = () => resolve();
    frame.srcdoc = certificateHtml(info);
    document.body.appendChild(frame);
  });
  frame.contentWindow?.focus();
  frame.contentWindow?.print();
  setTimeout(() => frame.remove(), 60000);
}
