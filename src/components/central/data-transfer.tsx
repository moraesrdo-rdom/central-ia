import { useState } from "react";
import { CheckCircle2, Download, FileSpreadsheet, Upload, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  dataToCsv,
  parseCentralCsv,
  type CsvImportResult,
  type ImportMode,
} from "@/lib/central-csv";
import { useCentral } from "./store";

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
export async function deliverFile(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type });
  const touch = matchMedia("(pointer: coarse)").matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return;
    } catch (error) {
      if ((error as DOMException).name === "AbortError") return;
    }
  }
  downloadBlob(blob, filename);
}
const labels = {
  tools: "IAs",
  prompts: "prompts",
  projects: "projetos",
  tasks: "tarefas",
} as const;
export function DataTransfer({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data, ready, storageError, importData } = useCentral();
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<CsvImportResult | null>(null);
  const [fileError, setFileError] = useState("");
  const [reading, setReading] = useState(false);
  const [mode, setMode] = useState<ImportMode>("merge");
  const [confirmReplace, setConfirmReplace] = useState(false);
  function close(nextOpen: boolean) {
    onOpenChange(nextOpen);
    if (!nextOpen) {
      setFileName("");
      setResult(null);
      setFileError("");
      setMode("merge");
      setConfirmReplace(false);
    }
  }
  function exportCsv() {
    const blob = new Blob([dataToCsv(data)], { type: "text/csv;charset=utf-8" });
    const date = new Date().toLocaleDateString("sv-SE");
    void deliverFile(blob, `central-de-ia-${date}.csv`);
  }
  async function selectFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setReading(true);
    setFileError("");
    setResult(null);
    setFileName(file.name);
    try {
      if (file.size > 5 * 1024 * 1024)
        throw new Error("O arquivo ultrapassa 5 MB. Divida os dados em arquivos menores.");
      setResult(parseCentralCsv(await file.text()));
    } catch (error) {
      setFileError(error instanceof Error ? error.message : "Não foi possível ler este arquivo.");
    } finally {
      setReading(false);
      event.target.value = "";
    }
  }
  function importCsv() {
    if (!result || result.errors.length || (mode === "replace" && !confirmReplace)) return;
    if (importData(result.data, mode)) close(false);
  }
  const importCount = result
    ? Object.values(result.data).reduce((total, entries) => total + entries.length, 0)
    : 0;
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="editor-content data-transfer-content">
        <DialogHeader>
          <DialogTitle>Dados e backup</DialogTitle>
          <DialogDescription>
            Leve sua central para uma planilha ou restaure seus dados neste navegador.
          </DialogDescription>
        </DialogHeader>
        <section className="transfer-section" aria-labelledby="export-title">
          <div className="transfer-section-heading">
            <span className="transfer-icon">
              <Download size={17} />
            </span>
            <div>
              <h3 id="export-title">Exportar para CSV</h3>
              <p>Baixe todos os registros em um arquivo compatível com Excel e LibreOffice.</p>
            </div>
          </div>
          <div className="transfer-counts" aria-label="Conteúdo da exportação">
            {(Object.keys(labels) as (keyof typeof labels)[]).map((kind) => (
              <span key={kind}>
                <strong>{data[kind].length}</strong> {labels[kind]}
              </span>
            ))}
          </div>
          <Button onClick={exportCsv} disabled={!ready} className="w-full">
            <Download />
            Baixar backup CSV
          </Button>
        </section>
        <section className="transfer-section" aria-labelledby="import-title">
          <div className="transfer-section-heading">
            <span className="transfer-icon">
              <Upload size={17} />
            </span>
            <div>
              <h3 id="import-title">Importar de CSV</h3>
              <p>Use um backup da Central de IA. Os dados atuais não mudam durante a leitura.</p>
            </div>
          </div>
          <label htmlFor="central-csv-file" className="csv-file-picker">
            <FileSpreadsheet size={22} />
            <span>
              <strong>{fileName || "Escolher arquivo CSV"}</strong>
              <small>{reading ? "Lendo arquivo..." : "Tamanho máximo: 5 MB"}</small>
            </span>
            <span className="csv-picker-action">Selecionar</span>
          </label>
          <input
            id="central-csv-file"
            className="csv-file-input"
            type="file"
            accept=".csv,text/csv"
            aria-label="Arquivo CSV para importação"
            disabled={!ready || storageError || reading}
            onChange={selectFile}
          />
          {fileError && (
            <div className="notice transfer-error" role="alert">
              <AlertCircle />
              <span>{fileError}</span>
            </div>
          )}
          {result && (
            <div className="import-preview" aria-live="polite">
              {result.errors.length ? (
                <div className="import-errors" role="alert">
                  <strong>Não foi possível validar o arquivo</strong>
                  <ul>
                    {result.errors.slice(0, 5).map((error) => (
                      <li key={error}>{error}</li>
                    ))}
                  </ul>
                  {result.errors.length > 5 && (
                    <p>Corrija estes e os outros {result.errors.length - 5} avisos no arquivo.</p>
                  )}
                </div>
              ) : (
                <>
                  <div className="import-valid">
                    <CheckCircle2 size={16} />
                    <span>
                      <strong>{importCount}</strong>{" "}
                      {importCount === 1 ? "registro reconhecido" : "registros reconhecidos"}
                    </span>
                  </div>
                  <div className="transfer-counts">
                    {(Object.keys(labels) as (keyof typeof labels)[]).map((kind) => (
                      <span key={kind}>
                        <strong>{result.data[kind].length}</strong> {labels[kind]}
                      </span>
                    ))}
                  </div>
                  <div className="field">
                    <label htmlFor="import-mode">Como importar?</label>
                    <select
                      id="import-mode"
                      className="field-select"
                      value={mode}
                      onChange={(event) => {
                        setMode(event.target.value as ImportMode);
                        setConfirmReplace(false);
                      }}
                    >
                      <option value="merge">Mesclar: manter dados e atualizar IDs iguais</option>
                      <option value="replace">Substituir: apagar os dados atuais</option>
                    </select>
                  </div>
                  {mode === "replace" && (
                    <div className="replace-warning">
                      <p>
                        <AlertCircle size={15} />
                        Esta ação substitui todos os dados atuais. Faça um backup antes.
                      </p>
                      <label>
                        <input
                          type="checkbox"
                          checked={confirmReplace}
                          onChange={(event) => setConfirmReplace(event.target.checked)}
                        />
                        Confirmo que quero substituir todos os dados.
                      </label>
                    </div>
                  )}
                  <Button
                    className="w-full"
                    disabled={!ready || storageError || (mode === "replace" && !confirmReplace)}
                    onClick={importCsv}
                  >
                    <Upload />
                    {mode === "replace" ? "Substituir todos os dados" : "Importar e mesclar dados"}
                  </Button>
                </>
              )}
            </div>
          )}
        </section>
        <p className="transfer-help">
          Dica: exporte um arquivo para usar como modelo. Não altere os nomes das colunas; valores
          em reais podem usar vírgula decimal.
        </p>
      </DialogContent>
    </Dialog>
  );
}
