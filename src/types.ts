export interface ProductStock {
  id: string;
  namaProduk: string;
  kategori: string;
  stokAwal: number;
  stokMasuk: number;
  stokKeluar: number;
  stokAkhir: number;
  tanggalUpdate: string;
  // Optional fields for transaction logs
  tanggal?: string;
  jumlah?: number;
  supplier?: string;
  username?: string;
}

export interface DashboardStats {
  totalProducts: number;
  totalStock: number;
  lowStockCount: number;
  bestSelling: ProductStock[];
  slowMoving: ProductStock[];
}
