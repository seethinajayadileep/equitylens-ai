import React, { useState } from 'react';

export default function PDFDownloadButton({
  companyName,
  ticker,
  rawData,
  verdict,
  analystResults,
  disabled
}) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(''); // '' | 'success' | 'error'
  const [errorMsg, setErrorMsg] = useState('');
  const [downloadedFile, setDownloadedFile] = useState('');

  const handleDownload = async () => {
    if (loading || disabled) return;
    
    setLoading(true);
    setStatus('');
    setErrorMsg('');
    setDownloadedFile('');
    
    try {
      // Dynamically import to keep initial bundle small
      const { pdf } = await import('@react-pdf/renderer');
      const InvestmentReportPDF = (await import('../pdf/InvestmentReportPDF')).default;
      
      const doc = <InvestmentReportPDF 
        companyName={companyName}
        ticker={ticker}
        rawData={rawData}
        verdict={verdict}
        analystResults={analystResults}
      />;
      
      const asPdf = pdf();
      asPdf.updateContainer(doc);
      const blob = await asPdf.toBlob();
      
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      const filename = `EquityLensAI_Report_${ticker || 'Company'}.pdf`;
      console.log(`[PDF] Generated blob size: ${blob.size} bytes. Filename: ${filename}`);
      
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      
      setTimeout(() => {
        URL.revokeObjectURL(url);
        document.body.removeChild(link);
      }, 1000);
      setDownloadedFile(filename);
      setStatus('success');
      
      // Keep success message visible for 10 seconds
      setTimeout(() => setStatus(''), 10000);
    } catch (err) {
      console.error('Failed to generate PDF:', err);
      setStatus('error');
      setErrorMsg(err.message || 'Failed to generate PDF');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      <button 
        onClick={handleDownload}
        disabled={loading || disabled}
        className="btn btn-outline"
        style={{ padding: '8px 16px', fontSize: '0.9rem' }}
      >
        {loading ? 'Generating PDF...' : 'Download PDF Report'}
      </button>
      
      {status === 'success' && (
        <span style={{ color: 'var(--success)', fontSize: '0.9rem', fontWeight: 500 }}>
          ✓ PDF downloaded: {downloadedFile}
        </span>
      )}
      {status === 'error' && (
        <span style={{ color: 'var(--pass)', fontSize: '14px', fontWeight: 'bold' }}>
          ✕ Failed to generate PDF: {errorMsg}
        </span>
      )}
    </div>
  );
}
