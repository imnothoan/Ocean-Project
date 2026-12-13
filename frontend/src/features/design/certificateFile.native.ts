import { File } from 'expo-file-system';
import { printToFileAsync } from 'expo-print';
import { isAvailableAsync, shareAsync } from 'expo-sharing';
import { certificateHtml, type CertificateInfo } from './certificateContent';

// Native: render a PDF and hand it to the system sheet, where the member saves it to Files or Drive.
export async function downloadCertificate(info: CertificateInfo) {
  if (!(await isAvailableAsync()))
    throw new Error('Chức năng lưu hoặc chia sẻ tệp chưa sẵn sàng trên thiết bị.');
  const { uri } = await printToFileAsync({ html: certificateHtml(info), width: 595, height: 842 });
  try {
    await shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: info.title, UTI: 'com.adobe.pdf' });
  } finally {
    const file = new File(uri);
    if (file.exists) file.delete();
  }
}
