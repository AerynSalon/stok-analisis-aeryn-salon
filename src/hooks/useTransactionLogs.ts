import { useState, useEffect, useCallback } from 'react';
import Papa from 'papaparse';

export interface TransactionLog {
  tanggal: string;
  namaProduk: string;
  jumlah: number;
  supplier?: string;
  username?: string;
  type: 'In' | 'Out';
}

export function useTransactionLogs(url: string | null, productName: string | null) {
  const [logs, setLogs] = useState<TransactionLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getCsvUrl = (baseUrl: string, sheetName: string) => {
    try {
      let id = baseUrl;
      if (baseUrl.includes('docs.google.com/spreadsheets/d/')) {
        const match = baseUrl.match(/\/d\/(.*?)(?:\/|$)/);
        if (match && match[1]) {
          id = match[1];
        } else {
          throw new Error('Invalid Google Sheets URL format.');
        }
      }
      return `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`;
    } catch (e: any) {
      throw new Error(e.message || 'Failed to parse Google Sheets URL.');
    }
  };

  const fetchLogs = useCallback(async () => {
    if (!url || !productName) return;
    
    setLoading(true);
    setError(null);

    try {
      const masukUrl = getCsvUrl(url, 'Barang_Masuk');
      const keluarUrl = getCsvUrl(url, 'Barang_Keluar');
      
      const [masukRes, keluarRes] = await Promise.all([
        fetch(masukUrl).catch(() => null),
        fetch(keluarUrl).catch(() => null)
      ]);

      let allLogs: TransactionLog[] = [];

      const parseCsv = (csvText: string, type: 'In' | 'Out'): Promise<TransactionLog[]> => {
        return new Promise((resolve) => {
          Papa.parse(csvText, {
            header: true,
            skipEmptyLines: true,
            complete: (results) => {
              const parsed: TransactionLog[] = results.data
                .map((row: any) => {
                  const getCol = (possibleNames: string[]) => {
                    const key = Object.keys(row).find(k => 
                      possibleNames.some(name => k.toLowerCase().replace(/\s+/g, '') === name.toLowerCase().replace(/\s+/g, ''))
                    );
                    return key ? row[key] : '';
                  };

                  return {
                    tanggal: getCol(['Tanggal', 'Date']),
                    namaProduk: getCol(['Nama Produk', 'NamaProduk', 'Product Name', 'Item']),
                    jumlah: parseFloat(getCol(['Jumlah', 'Quantity', 'Qty'])) || 0,
                    supplier: getCol(['Supplier', 'Vendor']),
                    username: getCol(['Username', 'User']),
                    type
                  };
                })
                .filter(log => log.namaProduk && log.namaProduk.toLowerCase() === productName.toLowerCase());
              resolve(parsed);
            },
            error: () => resolve([])
          });
        });
      };

      let masukText = '';
      let keluarText = '';

      if (masukRes && masukRes.ok) {
        masukText = await masukRes.text();
        const parsed = await parseCsv(masukText, 'In');
        allLogs = [...allLogs, ...parsed];
      }

      if (keluarRes && keluarRes.ok) {
        keluarText = await keluarRes.text();
        // Google Sheets returns the first sheet if the requested sheet doesn't exist.
        // If the text is exactly the same, it means Barang_Keluar probably doesn't exist.
        if (keluarText !== masukText) {
          const parsed = await parseCsv(keluarText, 'Out');
          allLogs = [...allLogs, ...parsed];
        }
      }

      // Sort by date descending (assuming DD/MM/YYYY HH:mm:ss format)
      allLogs.sort((a, b) => {
        const parseDate = (dateStr: string) => {
          if (!dateStr) return 0;
          // Try to parse DD/MM/YYYY HH:mm:ss
          const parts = dateStr.split(/[\s/:]+/);
          if (parts.length >= 3) {
            const day = parseInt(parts[0], 10);
            const month = parseInt(parts[1], 10) - 1;
            const year = parseInt(parts[2], 10);
            const hours = parts[3] ? parseInt(parts[3], 10) : 0;
            const minutes = parts[4] ? parseInt(parts[4], 10) : 0;
            const seconds = parts[5] ? parseInt(parts[5], 10) : 0;
            return new Date(year, month, day, hours, minutes, seconds).getTime();
          }
          return new Date(dateStr).getTime();
        };
        return parseDate(b.tanggal) - parseDate(a.tanggal);
      });

      setLogs(allLogs);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch transaction logs.');
    } finally {
      setLoading(false);
    }
  }, [url, productName]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return { logs, loading, error };
}
