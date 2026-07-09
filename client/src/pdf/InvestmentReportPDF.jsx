import React from 'react';
import { Document, Page, Text, View, Link } from '@react-pdf/renderer';
import { styles } from './pdfStyles';

export default function InvestmentReportPDF({
  companyName,
  ticker,
  rawData,
  verdict,
  analystResults
}) {
  const isInvest = verdict?.verdict === 'INVEST';
  const { overview = {}, quote = {} } = rawData || {};

  const renderFooter = (pageNumber, totalPages) => (
    <View style={styles.footer} fixed>
      <Text style={styles.footerText}>EquityLens AI Research</Text>
      <Text style={styles.footerText}>Page {pageNumber} of {totalPages}</Text>
    </View>
  );

  return (
    <Document>
      {/* Page 1: Executive Summary */}
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.brand}>EquityLens AI</Text>
          <View style={styles.companyInfo}>
            <Text style={styles.companyName}>{companyName || overview?.name}</Text>
            <Text style={styles.ticker}>{ticker} {overview?.exchange ? `| ${overview.exchange}` : ''}</Text>
          </View>
        </View>

        <View style={[styles.verdictBanner, isInvest ? styles.verdictInvest : styles.verdictPass]}>
          <View>
            <Text style={styles.metaLabel}>FINAL VERDICT</Text>
            <Text style={[styles.verdictTitle, isInvest ? styles.verdictTitleInvest : styles.verdictTitlePass]}>
              {verdict?.verdict}
            </Text>
          </View>
          <View style={styles.scoreCircle}>
            <Text style={[styles.scoreText, isInvest ? styles.verdictTitleInvest : styles.verdictTitlePass]}>
              {verdict?.overallScore}
            </Text>
          </View>
        </View>

        <View style={styles.metaGrid}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Conviction</Text>
            <Text style={styles.metaValue}>{verdict?.conviction}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Time Horizon</Text>
            <Text style={styles.metaValue}>{verdict?.timeHorizon}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Current Price</Text>
            <Text style={styles.metaValue}>${Number(quote?.currentPrice).toFixed(2)}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Target Price</Text>
            <Text style={styles.metaValue}>{verdict?.priceTarget}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Data As Of</Text>
            <Text style={styles.metaValue}>{rawData?.timestamp ? new Date(rawData.timestamp).toLocaleString() : new Date().toLocaleString()}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Data Sources</Text>
            <Text style={styles.metaValue}>Alpha Vantage, Finnhub</Text>
          </View>
        </View>

        {rawData?.fallbackUsed && (
          <Text style={[styles.paragraph, { color: '#d32f2f', fontWeight: 600, marginBottom: 15 }]}>
            ⚠️ Limited market data found. Report relies heavily on AI general knowledge.
          </Text>
        )}
        
        {rawData?.dataMode === 'mock' && (
          <Text style={[styles.paragraph, { color: '#d32f2f', fontWeight: 600, marginBottom: 15 }]}>
            ⚠️ TEST MODE: Showing static mock data. Not real market data.
          </Text>
        )}

        <Text style={styles.sectionTitle}>Executive Summary</Text>
        <Text style={styles.paragraph}>{verdict?.executiveSummary}</Text>

        <Text style={styles.sectionTitle}>Top Reasons to {verdict?.verdict}</Text>
        {verdict?.topReasons?.map((reason, i) => (
          <View key={i} style={styles.listItem}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.listContent}>{reason}</Text>
          </View>
        ))}

        <Text style={styles.sectionTitle}>Key Risks</Text>
        {verdict?.topRisks?.map((risk, i) => (
          <View key={i} style={styles.listItem}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.listContent}>{risk}</Text>
          </View>
        ))}

        <Text style={styles.sectionTitle}>Committee Alignment</Text>
        <Text style={styles.paragraph}>{verdict?.committeeDivision}</Text>

        <Text style={styles.disclaimer}>
          AI-generated research—not financial advice. This report was generated dynamically by the EquityLens AI multi-agent system (powered by DeepSeek V4) and is for informational purposes only.
        </Text>

        {renderFooter}
      </Page>

      {/* Page 2+: Detailed Analyst Reports */}
      {analystResults && analystResults.length > 0 && (
        <Page size="A4" style={styles.page}>
          <Text style={styles.sectionTitle}>Detailed Analyst Reports</Text>
          
          {analystResults.map((analyst, index) => {
            const data = analyst.data || {};
            // Filter out the score and other non-display properties to show as key-value pairs
            const displayKeys = Object.keys(data).filter(k => k !== 'score' && k !== 'reasoning');
            
            return (
              <View key={analyst.agent} style={styles.card} wrap={false}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>{analyst.agent}</Text>
                  <Text style={styles.cardScore}>Score: {data.score}/10</Text>
                </View>
                
                {data.reasoning && (
                  <Text style={[styles.paragraph, { marginBottom: 10, color: '#666' }]}>
                    {data.reasoning}
                  </Text>
                )}
                
                {displayKeys.map(key => {
                  const val = data[key];
                  if (!val || val === '') return null;
                  
                  return (
                    <View key={key} style={{ marginBottom: 6 }}>
                      <Text style={{ fontSize: 10, fontWeight: 700, color: '#666', textTransform: 'capitalize' }}>
                        {key.replace(/([A-Z])/g, ' $1').trim()}:
                      </Text>
                      {Array.isArray(val) ? (
                        val.map((item, i) => {
                          let displayItem = item;
                          if (typeof item === 'object' && item !== null) {
                            if (item.event && item.impact) {
                              displayItem = `${item.event}: ${item.impact}`;
                            } else {
                              displayItem = Object.entries(item).map(([k, v]) => `${k}: ${v}`).join(', ');
                            }
                          }
                          return (
                            <View key={i} style={styles.listItem}>
                              <Text style={styles.bullet}>-</Text>
                              <Text style={styles.listContent}>{String(displayItem)}</Text>
                            </View>
                          );
                        })
                      ) : (
                        <Text style={styles.paragraph}>
                          {typeof val === 'object' && val !== null 
                            ? Object.entries(val).map(([k, v]) => `${k}: ${v}`).join(', ')
                            : String(val)}
                        </Text>
                      )}
                    </View>
                  );
                })}
              </View>
            );
          })}
          
          {renderFooter}
        </Page>
      )}
    </Document>
  );
}
