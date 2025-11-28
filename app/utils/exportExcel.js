import * as XLSX from "xlsx";
import * as FileSystem from "expo-file-system";

export async function exportToExcel(data, filename, sheetname = "Sheet1") {
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetname);
  const wbout = XLSX.write(wb, { type: "base64", bookType: "xlsx" });
  const path = FileSystem.documentDirectory + filename;
  await FileSystem.writeAsStringAsync(path, wbout, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return path;
}
