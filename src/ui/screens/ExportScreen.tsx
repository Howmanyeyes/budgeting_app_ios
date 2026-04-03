import { useState } from "react";
import { useAppContext } from "@ui/app/AppProvider";
import "./ExportScreen.css";

export function ExportScreen() {
  const { loading, useCases } = useAppContext();
  const [message, setMessage] = useState<string>();
  const [busy, setBusy] = useState(false);

  const exportXlsx = async () => {
    if (!useCases) return;
    setBusy(true);
    setMessage(undefined);
    try {
      const file = await useCases.exportTransactionsXlsx();
      await shareOrDownload(file);
      setMessage("Export completed.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Export failed.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <section>
        <h1>Export</h1>
        <p>Loading...</p>
      </section>
    );
  }

  return (
    <section className="export-screen">
      <h1>Export</h1>
      <p>Create an .xlsx file with all transactions and share it via iOS share sheet.</p>
      <button type="button" className="export-btn" onClick={() => void exportXlsx()} disabled={busy}>
        {busy ? "Preparing..." : "Export .xlsx"}
      </button>
      {message ? <p className="export-note">{message}</p> : null}
    </section>
  );
}

async function shareOrDownload(file: File) {
  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean;
  };

  if (nav.share && nav.canShare?.({ files: [file] })) {
    await nav.share({
      files: [file],
      title: "Transactions export",
      text: "Budgeting app transactions"
    });
    return;
  }

  const objectUrl = URL.createObjectURL(file);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = file.name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}

