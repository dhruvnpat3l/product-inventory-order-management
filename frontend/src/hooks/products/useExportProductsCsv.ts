import { useState } from 'react';
import toast from 'react-hot-toast';
import { useAxiosWithAuth } from '../useAxios';
import { getApiErrorMessage } from '../hookTypes';
import type { ProductListParams } from './useProducts';

export const useExportProductsCsv = () => {
  const axiosWithAuth = useAxiosWithAuth();
  const [isExporting, setIsExporting] = useState(false);

  const exportCsv = async (params?: Omit<ProductListParams, 'page'>) => {
    try {
      setIsExporting(true);
      const res = await axiosWithAuth.get('/products/export-csv/', {
        params,
        responseType: 'blob',
      });
      const blobUrl = URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = 'products.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
      toast.success('Products exported to CSV!');
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Failed to export CSV.'));
    } finally {
      setIsExporting(false);
    }
  };

  return { exportCsv, isExporting };
};
