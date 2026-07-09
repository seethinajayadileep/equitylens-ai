import { StyleSheet, Font } from '@react-pdf/renderer';

Font.register({
  family: 'Inter',
  fonts: [
    { src: 'https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyeMZhrib2Bg-4.ttf', fontWeight: 400 },
    { src: 'https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuGKYMZhrib2Bg-4.ttf', fontWeight: 600 },
    { src: 'https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuFuYMZhrib2Bg-4.ttf', fontWeight: 700 },
  ]
});

export const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: 'Inter',
    backgroundColor: '#ffffff',
    color: '#1a1a1a',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 2,
    borderBottomColor: '#d32f2f',
    paddingBottom: 20,
    marginBottom: 20,
  },
  brand: {
    fontSize: 24,
    fontWeight: 700,
    color: '#d32f2f',
  },
  companyInfo: {
    textAlign: 'right',
  },
  companyName: {
    fontSize: 20,
    fontWeight: 700,
  },
  ticker: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  verdictBanner: {
    padding: 20,
    borderRadius: 8,
    marginBottom: 30,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  verdictInvest: {
    backgroundColor: '#e8f5e9',
    borderWidth: 1,
    borderColor: '#a5d6a7',
  },
  verdictPass: {
    backgroundColor: '#ffebee',
    borderWidth: 1,
    borderColor: '#ffcdd2',
  },
  verdictTitle: {
    fontSize: 28,
    fontWeight: 700,
  },
  verdictTitleInvest: {
    color: '#2e7d32',
  },
  verdictTitlePass: {
    color: '#c62828',
  },
  scoreCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scoreText: {
    fontSize: 20,
    fontWeight: 700,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 30,
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 8,
  },
  metaItem: {
    width: '50%',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  metaLabel: {
    fontSize: 10,
    color: '#666',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  metaValue: {
    fontSize: 14,
    fontWeight: 600,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 700,
    color: '#d32f2f',
    marginBottom: 15,
    marginTop: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 5,
  },
  paragraph: {
    fontSize: 11,
    lineHeight: 1.5,
    marginBottom: 10,
    color: '#333',
  },
  listItem: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  bullet: {
    width: 10,
    fontSize: 11,
  },
  listContent: {
    flex: 1,
    fontSize: 11,
    lineHeight: 1.4,
  },
  card: {
    backgroundColor: '#f9f9f9',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#eee',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: 700,
    color: '#1a1a1a',
  },
  cardScore: {
    fontSize: 12,
    fontWeight: 700,
    padding: '4 8',
    borderRadius: 4,
    backgroundColor: '#eee',
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 40,
    right: 40,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  footerText: {
    fontSize: 8,
    color: '#999',
  },
  disclaimer: {
    fontSize: 8,
    color: '#999',
    marginTop: 30,
    textAlign: 'center',
    lineHeight: 1.4,
  }
});
