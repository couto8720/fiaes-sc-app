import Link from "next/link";
import { DATA_TERMOS } from "@/lib/politica";

export const metadata = {
  title: "Termos de Utilização | Fiães SC",
  description: "Condições de utilização do site e da aplicação do Fiães Sport Clube.",
};

const EMAIL = "fiaes-sc@hotmail.com";

function dataPorExtenso(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric" });
}

function Seccao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-2xl font-bold text-white mt-8 mb-4">{titulo}</h2>
      {children}
    </section>
  );
}

function N({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <p>
      <strong className="text-white">{n}.</strong> {children}
    </p>
  );
}

function Lista({ children }: { children: React.ReactNode }) {
  return <ul className="list-disc pl-6 space-y-1">{children}</ul>;
}

const ligacao = "text-blue-400 underline hover:text-blue-300";

export default function TermosPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-slate-800 rounded-lg p-8 shadow-lg">
        <div className="mb-8">
          <Link href="/" className="text-blue-400 hover:text-blue-300 mb-4 inline-block">
            ← Voltar
          </Link>
          <h1 className="text-4xl font-bold text-white mb-2">Termos de Utilização</h1>
          <p className="text-slate-400">Última atualização: {dataPorExtenso(DATA_TERMOS)}</p>
        </div>

        <div className="prose prose-invert max-w-none text-slate-300 space-y-6">
          <Seccao titulo="1. Disposições introdutórias">
            <N n="1.1">
              Os presentes Termos de Utilização (doravante, os <strong>«Termos»</strong>) regulam o acesso e a
              utilização da aplicação do Fiães Sport Clube, disponível através do navegador de internet e que pode ser
              instalada no ecrã inicial de telemóveis, tablets e computadores (doravante, o <strong>«Serviço»</strong>).
            </N>
            <N n="1.2">
              O Serviço é disponibilizado pelo <strong>Fiães Sport Clube</strong>, associação desportiva sem fins
              lucrativos, com sede em Rua do Bolhão, n.º 391, 4505-314 Fiães (Santa Maria da Feira, Aveiro) e com o
              número de identificação de pessoa coletiva 502405244 (doravante, o <strong>«Clube»</strong>).
            </N>
            <N n="1.3">Para efeitos dos presentes Termos, entende-se por:</N>
            <Lista>
              <li>
                <strong>«Visitante»</strong>: qualquer pessoa que aceda ao Serviço sem sessão iniciada;
              </li>
              <li>
                <strong>«Adepto»</strong>: a pessoa que cria uma conta pessoal no Serviço, seja ou não sócia do Clube;
              </li>
              <li>
                <strong>«Staff»</strong>: os treinadores, delegados, seccionistas e membros da direção a quem o Clube
                atribui uma conta de gestão;
              </li>
              <li>
                <strong>«Utilizador»</strong>: qualquer Visitante, Adepto ou membro do Staff;
              </li>
              <li>
                <strong>«Painel»</strong>: a área reservada ao Staff, onde são registados jogos, resultados, marcadores,
                expulsões, classificações e torneios.
              </li>
            </Lista>
            <N n="1.4">
              Ao Visitante aplicam-se as cláusulas 1 a 4, 7, 9 e 12 a 14. Ao Adepto e ao Staff aplicam-se integralmente
              os presentes Termos.
            </N>
            <N n="1.5">
              A utilização do Serviço implica a aceitação dos presentes Termos. O Utilizador que não concorde com os
              mesmos deve abster-se de utilizar o Serviço.
            </N>
          </Seccao>

          <Seccao titulo="2. Licença de utilização e requisitos técnicos">
            <N n="2.1">
              O Clube concede ao Utilizador uma licença pessoal, gratuita, não exclusiva, intransmissível e revogável
              para utilizar o Serviço, exclusivamente para fins pessoais e não comerciais.
            </N>
            <N n="2.2">
              O Utilizador compromete-se a não descompilar, fazer engenharia reversa, modificar ou criar obras derivadas
              do Serviço, salvo nos limites expressamente permitidos por lei.
            </N>
            <N n="2.3">
              O Serviço requer acesso à internet e um navegador atualizado. Os custos de dados móveis cobrados pelo
              operador de telecomunicações são da responsabilidade do Utilizador.
            </N>
          </Seccao>

          <Seccao titulo="3. Conteúdo do Serviço">
            <N n="3.1">O Serviço disponibiliza informação desportiva sobre os escalões do Clube, nomeadamente:</N>
            <Lista>
              <li>o calendário dos jogos, com data, hora, local e competição;</li>
              <li>o acompanhamento dos jogos em tempo real (estado do jogo e marcador);</li>
              <li>os resultados, os marcadores e as expulsões;</li>
              <li>as classificações das competições;</li>
              <li>os torneios organizados ou disputados pelo Clube.</li>
            </Lista>
            <N n="3.2">
              O Serviço é <strong>gratuito</strong> e não contém publicidade.
            </N>
            <N n="3.3">
              A informação é introduzida pelo Staff do Clube. O Clube procura que seja exata e atualizada, mas{" "}
              <strong>não garante a ausência de erros, omissões ou atrasos</strong>, sobretudo durante o acompanhamento
              dos jogos em tempo real.
            </N>
            <N n="3.4">
              Os resultados e as classificações oficiais são os publicados pelas entidades organizadoras das
              competições, nomeadamente a Associação de Futebol de Aveiro e a Federação Portuguesa de Futebol. Em caso
              de divergência, prevalece sempre a informação dessas entidades.
            </N>
            <N n="3.5">
              Para proteger a privacidade e a segurança dos atletas, muitos dos quais são menores, os nomes dos
              marcadores e dos atletas expulsos são publicados de forma abreviada (primeiro nome e inicial do apelido).
            </N>
            <N n="3.6">
              O Serviço é exclusivamente informativo. Não é uma plataforma de apostas nem se destina a apoiar qualquer
              atividade de jogo ou aposta desportiva.
            </N>
            <N n="3.7">
              O Serviço poderá vir a enviar notificações sobre o início dos jogos, golos e resultados dos escalões
              seguidos pelo Adepto. Quando esta funcionalidade existir, o Adepto poderá ativá-la ou desativá-la a
              qualquer momento, no Serviço ou nas definições do seu dispositivo.
            </N>
          </Seccao>

          <Seccao titulo="4. Propriedade intelectual">
            <N n="4.1">
              O nome, o emblema, as cores e os restantes sinais distintivos do Clube, bem como o código, o design, os
              textos e os conteúdos do Serviço, pertencem ao Clube ou a quem lhe concedeu licença.
            </N>
            <N n="4.2">
              O Utilizador pode partilhar ligações e resultados, incluindo através do botão de partilha do Serviço, para
              fins pessoais e não comerciais, desde que não sugira uma ligação oficial ao Clube que não exista.
            </N>
            <N n="4.3">É proibido, sem autorização prévia e escrita do Clube:</N>
            <Lista>
              <li>
                extrair, copiar, indexar ou reutilizar de forma sistemática os conteúdos do Serviço, por meios manuais
                ou automáticos (por exemplo, programas de recolha automática de dados);
              </li>
              <li>reproduzir o Serviço, ou parte dele, noutra aplicação ou sítio na internet;</li>
              <li>utilizar os conteúdos ou a imagem do Clube para fins comerciais ou promocionais.</li>
            </Lista>
          </Seccao>

          <Seccao titulo="5. Criação e gestão de conta">
            <N n="5.1">
              A consulta do Serviço não exige conta. A conta de Adepto serve apenas para personalizar o Serviço,
              designadamente para seguir determinados escalões.
            </N>
            <N n="5.2">
              Para criar uma conta de Adepto, o interessado deve indicar o nome, o endereço de correio eletrónico, uma
              palavra-passe e a data de nascimento, e aceitar expressamente os presentes Termos e a Política de
              Privacidade.
            </N>
            <N n="5.3">
              <strong>Só pode criar conta quem tiver 13 anos ou mais.</strong> A data de nascimento serve apenas para
              confirmar esta condição no momento do registo e não fica guardada.
            </N>
            <N n="5.4">
              A conta fica criada quando o Adepto confirmar o endereço de correio eletrónico, através da ligação enviada
              pelo Serviço.
            </N>
            <N n="5.5">
              As contas do Staff são criadas pelo Clube, por convite, e dão acesso ao Painel apenas nos escalões que o
              Clube lhes atribuir.
            </N>
          </Seccao>

          <Seccao titulo="6. Segurança da conta">
            <N n="6.1">A conta é pessoal e intransmissível. O Utilizador não a deve partilhar com terceiros.</N>
            <N n="6.2">
              O Utilizador é responsável por manter a palavra-passe em segredo e por toda a utilização feita com a sua
              conta.
            </N>
            <N n="6.3">
              A palavra-passe deve ter, no mínimo, 8 caracteres, incluindo letras minúsculas e maiúsculas, um número e
              um carácter especial.
            </N>
            <N n="6.4">O Staff pode ter de confirmar a entrada no Painel com um segundo fator de autenticação.</N>
            <N n="6.5">
              Em caso de perda do dispositivo ou de suspeita de uso indevido da conta, o Utilizador deve alterar de
              imediato a palavra-passe e avisar o Clube através do contacto indicado na cláusula 14.
            </N>
          </Seccao>

          <Seccao titulo="7. Regras de conduta">
            <N n="7.1">
              O Utilizador compromete-se a utilizar o Serviço de boa-fé e de acordo com a lei. Em particular,
              compromete-se a não:
            </N>
            <Lista>
              <li>tentar aceder a contas, dados ou áreas do Serviço a que não tenha acesso;</li>
              <li>
                prejudicar o funcionamento do Serviço, nomeadamente com ataques informáticos, programas maliciosos ou
                pedidos automáticos em massa;
              </li>
              <li>utilizar o Serviço para fins ilegais, ou para ofender, ameaçar ou enganar outras pessoas;</li>
              <li>
                fazer-se passar por outra pessoa, nem atribuir a si próprio, sem o ser, a qualidade de sócio ou de
                membro do Staff.
              </li>
            </Lista>
            <N n="7.2">
              O Adepto pode, a qualquer momento, alterar o nome, o número de sócio e os escalões que segue na área «A
              minha conta».
            </N>
          </Seccao>

          <Seccao titulo="8. Deveres do Staff">
            <N n="8.1">O Staff compromete-se a:</N>
            <Lista>
              <li>introduzir dados corretos e, sempre que possível, em tempo real;</li>
              <li>corrigir com rapidez os erros de que tenha conhecimento;</li>
              <li>
                respeitar a privacidade dos atletas, em especial dos menores, não publicando nomes completos nem outros
                dados pessoais;
              </li>
              <li>utilizar o Painel apenas para os fins do Clube.</li>
            </Lista>
          </Seccao>

          <Seccao titulo="9. Disponibilidade, atualizações e responsabilidade">
            <N n="9.1">
              O Clube procura manter o Serviço disponível de forma contínua, mas não garante que funcione sem
              interrupções. O Serviço pode ficar indisponível por motivos de manutenção, atualizações, falhas técnicas
              ou causas alheias ao Clube.
            </N>
            <N n="9.2">
              O Clube pode atualizar, alterar, suspender ou terminar qualquer funcionalidade do Serviço, a todo o tempo.
              As atualizações ficam disponíveis automaticamente, sem que o Utilizador tenha de instalar nada.
            </N>
            <N n="9.3">
              Tratando-se de um serviço gratuito, o Clube não é responsável por danos indiretos resultantes da
              utilização do Serviço ou da impossibilidade de o utilizar, incluindo os que resultem de erros na
              informação, nos limites permitidos pela lei.
            </N>
            <N n="9.4">
              A limitação prevista no número anterior não se aplica aos casos de dolo ou culpa grave, nem afasta os
              direitos que a lei garante ao Utilizador.
            </N>
          </Seccao>

          <Seccao titulo="10. Suspensão e cancelamento de contas">
            <N n="10.1">
              O Clube pode suspender ou cancelar a conta do Utilizador que não cumpra os presentes Termos. Sempre que
              possível, o Clube avisa previamente o Utilizador e indica o motivo.
            </N>
            <N n="10.2">O Clube desativa a conta do Staff quando a pessoa deixar de colaborar com o Clube.</N>
          </Seccao>

          <Seccao titulo="11. Duração e cessação">
            <N n="11.1">
              A relação entre o Adepto e o Clube vigora por tempo indeterminado, a partir da criação da conta.
            </N>
            <N n="11.2">
              O Adepto pode pôr-lhe termo a qualquer momento, apagando a conta na área «A minha conta». A conta e os
              dados associados são apagados de forma definitiva. Retirar o Serviço do ecrã inicial do dispositivo não
              apaga a conta.
            </N>
            <N n="11.3">Antes de apagar a conta, o Adepto pode descarregar os seus dados na mesma área.</N>
          </Seccao>

          <Seccao titulo="12. Proteção de dados e armazenamento local">
            <N n="12.1">
              O tratamento dos dados pessoais está descrito na{" "}
              <Link href="/privacidade" className={ligacao}>
                Política de Privacidade
              </Link>
              , disponível no Serviço, na página «Privacidade», que deve ser lida em conjunto com os presentes Termos.
            </N>
            <N n="12.2">
              O Serviço utiliza apenas armazenamento local e cookies estritamente necessários ao seu funcionamento (por
              exemplo, para manter a sessão e guardar preferências). Não utiliza ferramentas de publicidade, de
              seguimento ou de análise de comportamento.
            </N>
          </Seccao>

          <Seccao titulo="13. Alteração dos Termos">
            <N n="13.1">
              O Clube pode alterar os presentes Termos. A data da última atualização é sempre indicada no topo do
              documento.
            </N>
            <N n="13.2">
              Quando a alteração for relevante, o Clube avisa os Utilizadores no Serviço com uma antecedência mínima de
              15 dias. O Adepto que não concorde com a alteração pode apagar a conta antes de esta produzir efeitos.
            </N>
          </Seccao>

          <Seccao titulo="14. Disposições finais e contacto">
            <N n="14.1">Os presentes Termos regem-se pela lei portuguesa.</N>
            <N n="14.2">
              Em caso de litígio, as partes procuram primeiro uma solução por acordo. Na falta de acordo, é competente o
              tribunal da comarca de Aveiro (juízos de Santa Maria da Feira), sem prejuízo das normas legais
              imperativas de proteção do consumidor.
            </N>
            <N n="14.3">
              Se alguma cláusula dos presentes Termos for considerada inválida, as restantes mantêm-se em vigor.
            </N>
            <N n="14.4">
              Para qualquer questão sobre os presentes Termos, o Utilizador pode contactar o Clube através do endereço
              de correio eletrónico{" "}
              <a href={`mailto:${EMAIL}`} className={ligacao}>
                {EMAIL}
              </a>
              .
            </N>
          </Seccao>
        </div>
      </div>
    </div>
  );
}
