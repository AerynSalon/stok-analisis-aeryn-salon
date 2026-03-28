import React, { useState, useEffect } from 'react';
import { ProductStock } from '../types';
import { X, TrendingUp, ArrowDown, Calendar, User, Truck, Search, ShoppingCart, ExternalLink, Loader2 } from 'lucide-react';
import { Badge } from './ui/Badge';
import { fetchShopeePrice, ShopeePriceResult } from '../services/geminiService';
import { useTransactionLogs } from '../hooks/useTransactionLogs';

interface ProductDetailsModalProps {
  product: ProductStock | null;
  sheetUrl: string | null;
  onClose: () => void;
}

export function ProductDetailsModal({ product, sheetUrl, onClose }: ProductDetailsModalProps) {
  const [priceData, setPriceData] = useState<ShopeePriceResult | null>(null);
  const [loadingPrice, setLoadingPrice] = useState(false);
  
  const { logs, loading: loadingLogs, error: logsError } = useTransactionLogs(
    sheetUrl, 
    product ? product.namaProduk : null
  );

  useEffect(() => {
    setPriceData(null);
    setLoadingPrice(false);
  }, [product]);

  const handleFetchPrice = async () => {
    if (!product) return;
    setLoadingPrice(true);
    try {
      const fetchedData = await fetchShopeePrice(product.namaProduk);
      setPriceData(fetchedData);
    } catch (error) {
      setPriceData({ price: "Gagal mengambil harga", link: "" });
    } finally {
      setLoadingPrice(false);
    }
  };

  if (!product) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-background border border-border rounded-xl shadow-lg w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div>
            <h2 className="text-xl font-semibold">{product.namaProduk}</h2>
            <p className="text-sm text-muted-foreground mt-1">Product Details & History</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-md hover:bg-muted text-muted-foreground transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {/* Info Card */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Overview</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-muted/50 p-4 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Category</p>
                  <p className="font-medium">{product.kategori}</p>
                </div>
                <div className="bg-muted/50 p-4 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1">Status</p>
                  {product.stokAkhir <= 0 ? (
                    <Badge variant="destructive">Out of Stock</Badge>
                  ) : product.stokAkhir < 5 ? (
                    <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300">Low Stock</Badge>
                  ) : (
                    <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300">In Stock</Badge>
                  )}
                </div>
              </div>

              <div className="bg-muted/50 p-4 rounded-lg flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Last Updated</p>
                  <p className="font-medium flex items-center">
                    <Calendar className="h-3 w-3 mr-2 text-muted-foreground" />
                    {product.tanggalUpdate || product.tanggal || 'N/A'}
                  </p>
                </div>
              </div>
              
              {/* Shopee Price Estimator */}
              <div className="bg-muted/50 p-4 rounded-lg col-span-2 flex flex-col gap-3 border border-orange-200 dark:border-orange-900/50">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Estimasi Harga Termurah (Shopee)</p>
                    {loadingPrice ? (
                      <p className="font-medium text-muted-foreground animate-pulse flex items-center">
                        <Search className="h-3 w-3 mr-2 animate-spin" /> Mencari harga di Shopee...
                      </p>
                    ) : priceData ? (
                      <p className="font-medium text-orange-600 dark:text-orange-400">{priceData.price}</p>
                    ) : (
                      <p className="font-medium text-muted-foreground">Belum dicek</p>
                    )}
                  </div>
                  {!priceData && !loadingPrice && (
                    <button 
                      onClick={handleFetchPrice}
                      className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-md text-xs font-medium flex items-center transition-colors"
                    >
                      <Search className="h-3 w-3 mr-1" /> Cek Harga
                    </button>
                  )}
                </div>
                {priceData && priceData.link && priceData.link.startsWith('http') && (
                  <div className="pt-3 mt-1 border-t border-orange-200/50 dark:border-orange-900/30">
                    <a 
                      href={priceData.link} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center w-full px-3 py-2 bg-orange-100 hover:bg-orange-200 text-orange-700 dark:bg-orange-900/30 dark:hover:bg-orange-900/50 dark:text-orange-300 rounded-md text-xs font-medium transition-colors"
                    >
                      <ShoppingCart className="h-3.5 w-3.5 mr-1.5" /> Beli Termurah di Shopee <ExternalLink className="h-3 w-3 ml-1.5" />
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Stock Stats */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Stock Movement</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="border border-border p-4 rounded-lg flex flex-col items-center justify-center text-center">
                  <span className="text-xs text-muted-foreground mb-1">Initial</span>
                  <span className="text-xl font-semibold">{product.stokAwal}</span>
                </div>
                <div className="border border-border p-4 rounded-lg flex flex-col items-center justify-center text-center bg-primary/5">
                  <span className="text-xs text-muted-foreground mb-1">Current</span>
                  <span className="text-2xl font-bold text-primary">{product.stokAkhir}</span>
                </div>
                <div className="border border-border p-4 rounded-lg flex flex-col items-center justify-center text-center">
                  <span className="text-xs text-muted-foreground mb-1 flex items-center text-green-600 dark:text-green-400">
                    <TrendingUp className="h-3 w-3 mr-1" /> In
                  </span>
                  <span className="text-xl font-semibold text-green-600 dark:text-green-400">+{product.stokMasuk}</span>
                </div>
                <div className="border border-border p-4 rounded-lg flex flex-col items-center justify-center text-center">
                  <span className="text-xs text-muted-foreground mb-1 flex items-center text-orange-600 dark:text-orange-400">
                    <ArrowDown className="h-3 w-3 mr-1" /> Out
                  </span>
                  <span className="text-xl font-semibold text-orange-600 dark:text-orange-400">-{product.stokKeluar}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Transaction History */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Recent Activity</h3>
            
            <div className="border border-border rounded-lg overflow-hidden">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium text-right">Qty</th>
                    <th className="px-4 py-3 font-medium">Supplier/User</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {loadingLogs ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                        <div className="flex items-center justify-center">
                          <Loader2 className="h-5 w-5 animate-spin mr-2" />
                          Loading transaction history...
                        </div>
                      </td>
                    </tr>
                  ) : logsError ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-red-500">
                        {logsError}
                      </td>
                    </tr>
                  ) : logs.length > 0 ? (
                    logs.map((log, index) => (
                      <tr key={index} className="hover:bg-muted/30">
                        <td className="px-4 py-3">{log.tanggal || 'N/A'}</td>
                        <td className="px-4 py-3">
                          {log.type === 'In' ? (
                            <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50 dark:bg-green-900/10 dark:border-green-900">Stock In</Badge>
                          ) : (
                            <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50 dark:bg-orange-900/10 dark:border-orange-900">Stock Out</Badge>
                          )}
                        </td>
                        <td className={`px-4 py-3 text-right font-medium ${log.type === 'In' ? 'text-green-600' : 'text-orange-600'}`}>
                          {log.type === 'In' ? '+' : '-'}{log.jumlah}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground flex items-center gap-1">
                          {log.type === 'In' ? (
                            <><Truck className="h-3 w-3" /> {log.supplier || log.username || 'System'}</>
                          ) : (
                            <><User className="h-3 w-3" /> {log.username || log.supplier || 'System'}</>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : product.stokMasuk > 0 || product.stokKeluar > 0 ? (
                    <>
                      {product.stokMasuk > 0 && (
                        <tr className="hover:bg-muted/30">
                          <td className="px-4 py-3">{product.tanggalUpdate || product.tanggal || 'N/A'}</td>
                          <td className="px-4 py-3">
                            <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50 dark:bg-green-900/10 dark:border-green-900">Stock In</Badge>
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-green-600">+{product.stokMasuk}</td>
                          <td className="px-4 py-3 text-muted-foreground flex items-center gap-1">
                            <Truck className="h-3 w-3" /> {product.supplier || 'System'}
                          </td>
                        </tr>
                      )}
                      {product.stokKeluar > 0 && (
                        <tr className="hover:bg-muted/30">
                          <td className="px-4 py-3">{product.tanggalUpdate || product.tanggal || 'N/A'}</td>
                          <td className="px-4 py-3">
                            <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50 dark:bg-orange-900/10 dark:border-orange-900">Stock Out</Badge>
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-orange-600">-{product.stokKeluar}</td>
                          <td className="px-4 py-3 text-muted-foreground flex items-center gap-1">
                            <User className="h-3 w-3" /> {product.username || 'System'}
                          </td>
                        </tr>
                      )}
                    </>
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                        No recent transactions found for this product.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted-foreground text-center mt-2">
              Note: Transaction history is fetched from Barang_Masuk and Barang_Keluar sheets.
            </p>
          </div>
        </div>
        
        {/* Footer */}
        <div className="p-4 border-t border-border bg-muted/20 flex justify-end">
          <button 
            onClick={onClose}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors text-sm font-medium"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
}
