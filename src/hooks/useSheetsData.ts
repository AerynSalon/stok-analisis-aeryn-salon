import { useState, useEffect, useCallback } from 'react';
import Papa from 'papaparse';
import { ProductStock } from '../types';

interface UseSheetsDataResult {
  data: ProductStock[];
  loading: boolean;
  error: string | null;
  fetchData: (url: string) => void;
  lastUpdated: Date | null;
}

export function useSheetsData(): UseSheetsDataResult {
  const [data, setData] = useState<ProductStock[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [currentUrl, setCurrentUrl] = useState<string | null>(null);

  const getCsvUrl = (url: string) => {
    try {
      // Handle both full URLs and just the ID
      let id = url;
      if (url.includes('docs.google.com/spreadsheets/d/')) {
        const match = url.match(/\/d\/(.*?)(?:\/|$)/);
        if (match && match[1]) {
          id = match[1];
        } else {
          throw new Error('Invalid Google Sheets URL format.');
        }
      }
      
      // Basic ID validation (alphanumeric and some special chars)
      if (!/^[a-zA-Z0-9-_]+$/.test(id)) {
        throw new Error('Invalid Google Sheets ID.');
      }

      return `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&sheet=Master_Stok`;
    } catch (e: any) {
      throw new Error(e.message || 'Failed to parse Google Sheets URL.');
    }
  };

  const fetchData = useCallback(async (url: string) => {
    if (!url) return;
    
    setLoading(true);
    setError(null);
    setCurrentUrl(url);

    try {
      const csvUrl = getCsvUrl(url);
      
      const response = await fetch(csvUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch data. Make sure the sheet is published to the web or accessible by "anyone with the link". Status: ${response.status}`);
      }
      
      const csvText = await response.text();
      
      Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          if (results.errors.length > 0) {
            console.error('CSV Parsing Errors:', results.errors);
            setError('Error parsing CSV data. Please check the sheet format.');
            setLoading(false);
            return;
          }

          const parsedData: ProductStock[] = results.data.map((row: any, index: number) => {
            // Flexible column matching (case insensitive, ignoring spaces)
            const getCol = (possibleNames: string[]) => {
              const key = Object.keys(row).find(k => 
                possibleNames.some(name => k.toLowerCase().replace(/\s+/g, '') === name.toLowerCase().replace(/\s+/g, ''))
              );
              return key ? row[key] : '';
            };

            const namaProduk = getCol(['Nama Produk', 'NamaProduk', 'Product Name', 'Item']);
            const kategori = getCol(['Kategori', 'Category', 'Kategori Produk']);
            const stokAwal = parseFloat(getCol(['Stok Awal', 'StokAwal', 'Initial Stock'])) || 0;
            const stokMasuk = parseFloat(getCol(['Stok Masuk', 'StokMasuk', 'In', 'Stock In'])) || 0;
            const stokKeluar = parseFloat(getCol(['Stok Keluar', 'StokKeluar', 'Out', 'Stock Out'])) || 0;
            const stokAkhir = parseFloat(getCol(['Stok Sekarang', 'Stok Akhir', 'StokAkhir', 'Final Stock', 'Current Stock'])) || (stokAwal + stokMasuk - stokKeluar);
            const tanggalUpdate = getCol(['Tanggal Update', 'TanggalUpdate', 'Last Update', 'Date']);
            
            // Fallbacks for transaction logs
            const tanggal = getCol(['Tanggal', 'Date']);
            const jumlah = parseFloat(getCol(['Jumlah', 'Quantity', 'Qty'])) || 0;
            const supplier = getCol(['Supplier', 'Vendor']);
            const username = getCol(['Username', 'User']);

            return {
              id: `prod-${index}-${Date.now()}`,
              namaProduk: namaProduk || `Unknown Product ${index + 1}`,
              kategori: kategori || 'Uncategorized',
              stokAwal,
              stokMasuk,
              stokKeluar,
              stokAkhir: stokAkhir || jumlah, // Fallback to jumlah if stokAkhir is 0
              tanggalUpdate: tanggalUpdate || tanggal || new Date().toLocaleDateString(),
              tanggal: tanggal || new Date().toLocaleDateString(),
              jumlah,
              supplier: supplier || 'Unknown',
              username: username || 'Unknown'
            };
          });

          if (parsedData.length === 0) {
            setError('No data found in the sheet. Please ensure it has the correct columns.');
          } else {
            setData(parsedData);
            setLastUpdated(new Date());
          }
          setLoading(false);
        },
        error: (error: any) => {
          setError(`Failed to parse CSV: ${error.message}`);
          setLoading(false);
        }
      });
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
      setLoading(false);
    }
  }, []);

  // Auto-refresh every 5 minutes if URL is set
  useEffect(() => {
    if (!currentUrl) return;

    const intervalId = setInterval(() => {
      fetchData(currentUrl);
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(intervalId);
  }, [currentUrl, fetchData]);

  return { data, loading, error, fetchData, lastUpdated };
}
