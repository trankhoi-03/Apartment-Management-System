import { useRef, useState } from "react";
import api from "../../api/axios";
import { getDownloadFilename } from "../../utils/download";

const button = "rounded-xl border px-4 py-2 text-sm font-semibold disabled:opacity-50";

export default function BillExcelActions({ houseId, billingMonth, onImported }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState(null);
  const params = { house_id: houseId, billing_month: billingMonth };
  const disabled = !houseId || !billingMonth || Boolean(busy);

  async function downloadTemplate() {
    setBusy("download");
    setNotice(null);
    try {
      const response = await api.get("/bills/excel/template", { params, responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = getDownloadFilename(response.headers["content-disposition"], "Mau-hoa-don.xlsx");
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      let message = "Không tải được mẫu hóa đơn.";
      if (error.response?.data instanceof Blob) {
        const data = await error.response.data.text().then(JSON.parse).catch(() => null);
        if (typeof data?.detail === "string") message = data.detail;
      }
      setNotice({ error: message });
    } finally {
      setBusy("");
    }
  }

  async function importFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy("import");
    setNotice(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const { data } = await api.post("/bills/excel/import", form, {
        params,
        headers: { "Content-Type": "multipart/form-data" },
      });
      setNotice(data);
      onImported(data.created);
    } catch (error) {
      const detail = error.response?.data?.detail;
      setNotice({
        error: typeof detail === "string" ? detail : "Chưa tạo hóa đơn nào. Kiểm tra tệp và thử lại.",
        errors: detail?.errors,
        skipped: detail?.skipped,
      });
    } finally {
      setBusy("");
    }
  }

  return (
    <section aria-label="Nhập hóa đơn Excel" className="mb-4 rounded-2xl border border-gray-200 bg-white p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-gray-600">
          {houseId && billingMonth
            ? "Tải mẫu theo nhà và kỳ, điền chỉ số cùng các khoản phí rồi nhập tệp .xlsx để tạo hóa đơn chờ gửi."
            : "Chọn một nhà trọ và kỳ hóa đơn để dùng mẫu Excel."}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={disabled} onClick={downloadTemplate}
            className={button + " border-gray-200 text-gray-700 hover:bg-gray-50"}>
            {busy === "download" ? "Đang tải mẫu…" : "Tải mẫu Excel"}
          </button>
          <button type="button" disabled={disabled} onClick={() => inputRef.current?.click()}
            className={button + " border-blue-600 bg-blue-600 text-white hover:bg-blue-700"}>
            {busy === "import" ? "Đang nhập…" : "Nhập Excel"}
          </button>
          <input ref={inputRef} type="file" accept=".xlsx" hidden onChange={importFile} />
        </div>
      </div>
      {notice && (
        <div role={notice.error ? "alert" : "status"} className="mt-3 space-y-1 text-sm text-gray-700">
          {notice.error && <p className="text-red-700">{notice.error}</p>}
          {notice.created > 0 && <p className="text-green-700">Đã tạo {notice.created} hóa đơn chờ gửi.</p>}
          {notice.errors?.length > 0 && (
            <ul className="max-h-48 list-disc overflow-y-auto pl-5 text-red-700">
              {notice.errors.map(({ row, column, message }) => (
                <li key={[row, column, message].join("-")}>
                  Dòng {row}{column ? " · " + column : ""} — {message}
                </li>
              ))}
            </ul>
          )}
          {notice.skipped?.length > 0 && (
            <p className="break-words">Đã có hóa đơn trong kỳ cho {notice.skipped.length} phòng ({notice.skipped.map(({ room }) => room).join(", ")}).</p>
          )}
        </div>
      )}
    </section>
  );
}
