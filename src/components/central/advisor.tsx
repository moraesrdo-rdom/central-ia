import { useMemo, useState } from "react";
import { ArrowUpRight, Copy, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useCentral } from "./store";
import { PageHeading, ToolMark } from "./visuals";
import { safeLink, type Entry } from "@/lib/central-data";
import { recommendTools, type ToolPick } from "@/lib/central-advisor";

const examples = [
  "Compare os melhores celulares até R$ 2.000 com fontes",
  "Escreva uma legenda para um vídeo de afiliado",
  "Corrige esse erro de JavaScript no meu código",
  "Quero criar uma capa para o meu vídeo",
];

function OpenButton({ tool }: { tool: Entry }) {
  const link = safeLink(tool.link);
  if (!link) return null;
  return (
    <Button asChild variant="ghost" size="icon" title={`Abrir ${tool.name}`}>
      <a href={link} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${tool.name}`}>
        <ArrowUpRight />
      </a>
    </Button>
  );
}

function PickRow({ pick }: { pick: ToolPick }) {
  return (
    <div className="recommended-tool">
      <ToolMark name={pick.tool.name} />
      <span>{pick.tool.name}</span>
      <OpenButton tool={pick.tool} />
    </div>
  );
}

export function AdvisorPage() {
  const { data, openEditor } = useCentral();
  const [question, setQuestion] = useState("");
  const [submitted, setSubmitted] = useState("");
  const result = useMemo(
    () => (submitted ? recommendTools(submitted, data.tools) : null),
    [submitted, data.tools],
  );
  const ask = (text: string) => setSubmitted(text.trim());
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(submitted);
      toast.success("Dúvida copiada. Cole na IA escolhida.");
    } catch {
      toast.error("Não foi possível copiar.");
    }
  };

  return (
    <div className="assistant-layout">
      <PageHeading
        title="Qual IA usar?"
        description="Escreva sua dúvida. Eu escolho a melhor entre as IAs que você cadastrou."
      />
      <div className="advisor-input">
        <Textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) ask(question);
          }}
          placeholder="Ex.: preciso comparar três celulares e escrever uma legenda para o vídeo"
          rows={4}
          aria-label="Sua dúvida"
        />
        <div className="advisor-actions">
          <Button onClick={() => ask(question)} disabled={!question.trim()}>
            <Sparkles />
            Escolher IA
          </Button>
        </div>
        <div className="advisor-examples">
          {examples.map((example) => (
            <Button
              key={example}
              variant="outline"
              size="sm"
              onClick={() => {
                setQuestion(example);
                ask(example);
              }}
            >
              {example}
            </Button>
          ))}
        </div>
      </div>

      {result && (
        <section className="recommendation-result" aria-live="polite">
          {result.primary ? (
            <>
              <div className="eyebrow">Sua recomendação</div>
              <h2>
                {result.confident
                  ? `Use ${result.primary.tool.name}.`
                  : `Talvez ${result.primary.tool.name}.`}
              </h2>
              <ul className="advisor-reasons">
                {result.primary.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
              {!result.confident && (
                <p>Não tenho certeza. Descreva melhor o que você quer para eu acertar.</p>
              )}
              <div className="recommended-tools">
                <PickRow pick={result.primary} />
                <Button variant="outline" size="sm" onClick={copy}>
                  <Copy />
                  Copiar dúvida
                </Button>
              </div>
              {result.alternatives.length > 0 && (
                <>
                  <div className="eyebrow">Outras opções</div>
                  <div className="recommended-tools">
                    {result.alternatives.map((pick) => (
                      <PickRow key={pick.tool.id} pick={pick} />
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <div className="eyebrow">Sem correspondência</div>
              <h2>Nenhuma IA cadastrada serve bem para isso.</h2>
              <p>
                {result.detected.length > 0
                  ? `Parece ser uma tarefa de ${result.detected[0]?.label}.`
                  : "Não consegui identificar o tipo de tarefa. Tente descrever com mais detalhes."}
              </p>
            </>
          )}
          {result.missing.length > 0 && (
            <p>
              Você não tem IA ativa para essa tarefa. Sugestão: {result.missing.join(" ou ")}.
            </p>
          )}
          {(!result.primary || result.missing.length > 0) && (
            <Button variant="outline" onClick={() => openEditor("tools")}>
              <Plus />
              Cadastrar ferramenta
            </Button>
          )}
        </section>
      )}
    </div>
  );
}
