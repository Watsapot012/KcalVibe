import React from 'react';
import { AlertCircle } from 'lucide-react';
import { FoodPhotoScanner } from './FoodPhotoScanner';

export function AiScanSimulatorView() {
  return (
    <div className="space-y-6">
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
        <div className="text-sm text-blue-950">
          <div className="font-bold">
            โหมดถ่ายรูปและจำลองการสแกนอาหาร (Camera & Simulated Food Scan)
          </div>
          <p className="text-xs text-blue-800 mt-1 leading-relaxed">
            สามารถเปิดกล้องถ่ายรูปอาหารจริงหรืออัปโหลดรูปภาพจากเครื่อง เพื่อจับคู่กับเมนูในระบบ
            แสดงรายละเอียดสารอาหารครบถ้วน และบันทึกลงไดอารี่ประจำวันได้ทันทีโดยไม่มีค่าใช้จ่ายหรือ API ภายนอก
          </p>
        </div>
      </div>

      <FoodPhotoScanner />
    </div>
  );
}
