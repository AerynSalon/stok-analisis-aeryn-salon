import React, { useState, useMemo } from 'react';
import { useSheetsData } from '../hooks/useSheetsData';
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card';
import { Input } from './ui/Input';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/Table';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from 'recharts';
import { AlertCircle, Download, RefreshCw, Search, Moon, Sun, Link as LinkIcon, TrendingUp, Package, AlertTriangle, ArrowDown } from 'lucide-react';
import { ProductStock } from '../types';
import { ProductDetailsModal } from './ProductDetailsModal';

const COLORS = ['#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6'];

export default function Dashboard() {
  const [urlInput, setUrlInput] = useState('https://docs.google.com/spreadsheets/d/1YCbssi_KfaheR1_xLEXp1EsDOoCztheYCyZfceKjCgM/edit?usp=sharing');
  const { data, loading, error, fetchData, lastUpdated } = useSheetsData();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('All');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductStock | null>(null);

  // Auto-fetch on initial load
  React.useEffect(() => {
    if (urlInput) {
      fetchData(urlInput);
    }
  }, []); // Empty dependency array means this runs once on mount

  const handleFetch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchData(urlInput);
  };

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
    document.documentElement.classList.toggle('dark');
  };

  // Process Data
  const categories = useMemo(() => {
    const cats = new Set(data.map(item => item.kategori));
    return ['All', ...Array.from(cats)];
  }, [data]);

  const dates = useMemo(() => {
    const dts = new Set(data.map(item => item.tanggalUpdate));
    return ['All', ...Array.from(dts).sort()];
  }, [data]);

  const filteredData = useMemo(() => {
    return data.filter(item => {
      const matchesSearch = item.namaProduk.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = categoryFilter === 'All' || item.kategori === categoryFilter;
      const matchesDate = dateFilter === 'All' || item.tanggalUpdate === dateFilter;
      return matchesSearch && matchesCategory && matchesDate;
    });
  }, [data, searchTerm, categoryFilter, dateFilter]);

  const stats = useMemo(() => {
    const totalStock = data.reduce((sum, item) => sum + item.stokAkhir, 0);
    const lowStockCount = data.filter(item => item.stokAkhir < 5).length;
    const sortedByOut = [...data].sort((a, b) => b.stokKeluar - a.stokKeluar);
    const bestSelling = sortedByOut.slice(0, 5);
    const slowMoving = sortedByOut.filter(item => item.stokKeluar === 0).slice(0, 5);

    return {
      totalProducts: data.length,
      totalStock,
      lowStockCount,
      bestSelling,
      slowMoving
    };
  }, [data]);

  const categoryData = useMemo(() => {
    const catMap = new Map<string, number>();
    data.forEach(item => {
      catMap.set(item.kategori, (catMap.get(item.kategori) || 0) + item.stokAkhir);
    });
    return Array.from(catMap.entries()).map(([name, value]) => ({ name, value }));
  }, [data]);

  const timeSeriesData = useMemo(() => {
    const dateMap = new Map<string, { date: string, in: number, out: number }>();
    data.forEach(item => {
      const date = item.tanggalUpdate || 'Unknown';
      if (!dateMap.has(date)) {
        dateMap.set(date, { date, in: 0, out: 0 });
      }
      const entry = dateMap.get(date)!;
      entry.in += item.stokMasuk;
      entry.out += item.stokKeluar;
    });
    return Array.from(dateMap.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [data]);

  const exportToCSV = () => {
    if (filteredData.length === 0) return;
    
    const headers = ['Nama Produk', 'Kategori', 'Stok Awal', 'Stok Masuk', 'Stok Keluar', 'Stok Akhir', 'Tanggal Update'];
    const csvContent = [
      headers.join(','),
      ...filteredData.map(item => 
        `"${item.namaProduk}","${item.kategori}",${item.stokAwal},${item.stokMasuk},${item.stokKeluar},${item.stokAkhir},"${item.tanggalUpdate}"`
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `aeryn_salon_stock_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className={`min-h-screen bg-background text-foreground transition-colors duration-200 ${isDarkMode ? 'dark' : ''}`}>
      <div className="container mx-auto p-4 md:p-6 lg:p-8 max-w-7xl">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">
              Aeryn Salon Stock
            </h1>
            <p className="text-muted-foreground mt-1">Real-time inventory analysis</p>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <Button variant="outline" size="icon" onClick={toggleDarkMode} className="shrink-0">
              {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
            {data.length > 0 && (
              <>
                <Button variant="outline" onClick={() => fetchData(urlInput)} disabled={loading} className="shrink-0">
                  <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
                <Button onClick={exportToCSV} className="bg-purple-600 hover:bg-purple-700 text-white shrink-0">
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </>
            )}
          </div>
        </header>

        {/* Input Section */}
        <Card className="mb-8 border-purple-200 dark:border-purple-900 shadow-sm">
          <CardContent className="pt-6">
            <form onSubmit={handleFetch} className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-grow">
                <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input 
                  type="url" 
                  placeholder="Paste Google Sheets link here (must be public / anyone with link)" 
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  className="pl-10 border-purple-200 focus-visible:ring-purple-500"
                  required
                />
              </div>
              <Button type="submit" disabled={loading} className="bg-purple-600 hover:bg-purple-700 text-white min-w-[120px]">
                {loading ? 'Loading...' : 'Analyze Data'}
              </Button>
            </form>
            {error && (
              <div className="mt-4 p-3 bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 rounded-md flex items-center text-sm">
                <AlertCircle className="h-4 w-4 mr-2 shrink-0" />
                {error}
              </div>
            )}
            {lastUpdated && !error && (
              <p className="text-xs text-muted-foreground mt-3 flex items-center">
                <RefreshCw className="h-3 w-3 mr-1" /> Last updated: {lastUpdated.toLocaleTimeString()} (Auto-refreshes every 5m)
              </p>
            )}
          </CardContent>
        </Card>

        {data.length === 0 && !loading && !error && (
          <div className="text-center py-20">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-600 mb-4">
              <Package className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-semibold mb-2">No Data Loaded</h2>
            <p className="text-muted-foreground max-w-md mx-auto">
              Paste your Google Sheets link above to start analyzing your salon's inventory. Make sure the sheet is accessible to "Anyone with the link".
            </p>
          </div>
        )}

        {data.length > 0 && (
          <>
            {stats.lowStockCount > 0 && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 dark:bg-red-900/20 dark:border-red-900/50">
                <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-red-800 dark:text-red-300">Low Stock Alert</h4>
                  <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                    {stats.lowStockCount} product(s) have a quantity below 5. Please check the inventory table.
                  </p>
                </div>
              </div>
            )}

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <Card className="border-l-4 border-l-purple-500">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Products</p>
                      <h3 className="text-3xl font-bold mt-2">{stats.totalProducts}</h3>
                    </div>
                    <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg text-purple-600">
                      <Package className="h-5 w-5" />
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="border-l-4 border-l-blue-500">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Stock Items</p>
                      <h3 className="text-3xl font-bold mt-2">{stats.totalStock}</h3>
                    </div>
                    <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-600">
                      <TrendingUp className="h-5 w-5" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-red-500">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Low Stock (&lt; 5)</p>
                      <h3 className="text-3xl font-bold mt-2 text-red-600 dark:text-red-400">{stats.lowStockCount}</h3>
                    </div>
                    <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg text-red-600">
                      <AlertTriangle className="h-5 w-5" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-orange-500">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Slow Moving</p>
                      <h3 className="text-3xl font-bold mt-2 text-orange-600 dark:text-orange-400">{stats.slowMoving.length}</h3>
                    </div>
                    <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg text-orange-600">
                      <ArrowDown className="h-5 w-5" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              <Card>
                <CardHeader>
                  <CardTitle>Top 5 Best Selling Products</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.bestSelling} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--color-border)" opacity={0.5} />
                        <XAxis type="number" stroke="var(--color-muted-foreground)" fontSize={12} />
                        <YAxis dataKey="namaProduk" type="category" width={120} stroke="var(--color-muted-foreground)" fontSize={12} tick={{fill: 'currentColor'}} />
                        <RechartsTooltip 
                          contentStyle={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}
                          itemStyle={{ color: 'var(--color-foreground)' }}
                        />
                        <Bar dataKey="stokKeluar" name="Stock Out" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Stock Distribution by Category</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {categoryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <RechartsTooltip 
                          contentStyle={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle>Stock Movement Trend (In vs Out)</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={timeSeriesData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.5} />
                        <XAxis dataKey="date" stroke="var(--color-muted-foreground)" fontSize={12} tick={{fill: 'currentColor'}} />
                        <YAxis stroke="var(--color-muted-foreground)" fontSize={12} tick={{fill: 'currentColor'}} />
                        <RechartsTooltip 
                          contentStyle={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)', color: 'var(--color-foreground)' }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Line type="monotone" dataKey="in" name="Stock In" stroke="#22c55e" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                        <Line type="monotone" dataKey="out" name="Stock Out" stroke="#f97316" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Data Table Section */}
            <Card>
              <CardHeader className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4">
                <CardTitle>Inventory Details</CardTitle>
                <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search products..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <select
                    className="flex h-10 w-full sm:w-40 items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                  >
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                  <select
                    className="flex h-10 w-full sm:w-40 items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                  >
                    {dates.map(date => (
                      <option key={date} value={date}>{date === 'All' ? 'All Dates' : date}</option>
                    ))}
                  </select>
                </div>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Product Name</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead className="text-right">Initial</TableHead>
                        <TableHead className="text-right">In</TableHead>
                        <TableHead className="text-right">Out</TableHead>
                        <TableHead className="text-right">Current</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredData.length > 0 ? (
                        filteredData.map((item) => (
                          <TableRow 
                            key={item.id} 
                            className={`cursor-pointer hover:bg-muted/50 transition-colors ${item.stokAkhir < 5 ? "bg-red-50/50 dark:bg-red-900/10" : ""}`}
                            onClick={() => setSelectedProduct(item)}
                          >
                            <TableCell className="font-medium">{item.namaProduk}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className="font-normal">{item.kategori}</Badge>
                            </TableCell>
                            <TableCell className="text-right">{item.stokAwal}</TableCell>
                            <TableCell className="text-right text-green-600 dark:text-green-400">+{item.stokMasuk}</TableCell>
                            <TableCell className="text-right text-orange-600 dark:text-orange-400">-{item.stokKeluar}</TableCell>
                            <TableCell className={`text-right font-bold ${item.stokAkhir < 5 ? "text-red-600 dark:text-red-400" : ""}`}>
                              {item.stokAkhir}
                            </TableCell>
                            <TableCell>
                              {item.stokAkhir <= 0 ? (
                                <Badge variant="destructive">Out of Stock</Badge>
                              ) : item.stokAkhir < 5 ? (
                                <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200 dark:bg-yellow-900/50 dark:text-yellow-300">Low Stock</Badge>
                              ) : (
                                <Badge variant="secondary" className="bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900/50 dark:text-green-300">In Stock</Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                            No products found matching your filters.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
      
      {/* Product Details Modal */}
      <ProductDetailsModal 
        product={selectedProduct} 
        sheetUrl={urlInput}
        onClose={() => setSelectedProduct(null)} 
      />
    </div>
  );
}
