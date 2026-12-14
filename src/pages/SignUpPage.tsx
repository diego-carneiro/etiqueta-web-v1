import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import TermsOfUse from "@/components/TermsOfUse";
import PrivacyPolicies from "@/components/PrivacyPolicies";
import { useRegisterCompany } from "@/api/hooks/useRegisterAuth";
import { CheckIcon } from "@/components/webloja/ui";

/**
 * Cadastro da loja (Correções V1): 4 etapas — Acesso, Loja, Serviços e
 * horários, Revisar e enviar — e a tela final "Aguardando aprovação".
 * Layout e classes `cad-*` portados do protótipo aprovado.
 */

const dig = (x: string) => x.replace(/\D/g, "");
const MASK = {
  cnpj: (x: string) =>
    dig(x)
      .slice(0, 14)
      .replace(/^(\d{2})(\d)/, "$1.$2")
      .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/\.(\d{3})(\d)/, ".$1/$2")
      .replace(/(\d{4})(\d)/, "$1-$2"),
  cep: (x: string) => {
    const d = dig(x).slice(0, 8);
    return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
  },
  zap: (x: string) => {
    const d = dig(x).slice(0, 11);
    if (d.length <= 2) return d;
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
  },
  uf: (x: string) => x.replace(/[^a-zA-Z]/g, "").slice(0, 2).toUpperCase(),
  num: (x: string) => x.replace(/[^0-9a-zA-Z/ -]/g, "").slice(0, 10),
};

const cnpjOk = (x: string) => {
  const c = dig(x);
  if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
  const calc = (n: number) => {
    let t = 0;
    let p = n - 7;
    for (let i = 0; i < n; i++) {
      t += Number(c[i]) * p--;
      if (p < 2) p = 9;
    }
    const r = t % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(12) === Number(c[12]) && calc(13) === Number(c[13]);
};

const UFS =
  "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(
    " ",
  );
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type FieldDef = {
  k: string;
  l: string;
  type?: string;
  req?: boolean;
  w?: "" | "meia" | "terco" | "doisterco";
  ph?: string;
  im?: "text" | "tel" | "email" | "numeric" | "url";
  ac?: string;
  max?: number;
  mask?: (x: string) => string;
  msg?: string;
  ok?: (x: string) => true | string;
  dica?: string;
  opc?: boolean;
};

type Group = { titulo: string; opc?: boolean; olho?: boolean; campos: FieldDef[] };

/** Serviços do protótipo → ID do catálogo do backend (src/lib/maintenanceServices.ts). */
const SERVICES: { nome: string; id: number | null }[] = [
  { nome: "Óleo do motor", id: 1 },
  { nome: "Filtro de óleo", id: 2 },
  { nome: "Filtro de ar", id: 7 },
  { nome: "Filtro de combustível", id: 8 },
  { nome: "Filtro de cabine", id: 9 },
  { nome: "Óleo de câmbio manual", id: 3 },
  { nome: "Óleo de câmbio automático (parcial)", id: 3 },
  { nome: "Óleo de câmbio automático (completa)", id: 3 },
  { nome: "Fluido de freio", id: 5 },
  { nome: "Óleo de direção", id: 4 },
  { nome: "Limpeza do arrefecimento", id: 6 },
  { nome: "Outros serviços", id: null },
];

type Day = {
  id: string;
  nome: string;
  /** DayOfWeek do backend (.NET): 0 = domingo ... 6 = sábado. */
  dow: number;
  on: boolean;
  ini: string;
  fim: string;
};

const INITIAL_DAYS: Day[] = [
  { id: "seg", nome: "Segunda-feira", dow: 1, on: false, ini: "08:00", fim: "18:00" },
  { id: "ter", nome: "Terça-feira", dow: 2, on: false, ini: "08:00", fim: "18:00" },
  { id: "qua", nome: "Quarta-feira", dow: 3, on: false, ini: "08:00", fim: "18:00" },
  { id: "qui", nome: "Quinta-feira", dow: 4, on: false, ini: "08:00", fim: "18:00" },
  { id: "sex", nome: "Sexta-feira", dow: 5, on: false, ini: "08:00", fim: "18:00" },
  { id: "sab", nome: "Sábado", dow: 6, on: false, ini: "08:00", fim: "13:00" },
  { id: "dom", nome: "Domingo", dow: 0, on: false, ini: "08:00", fim: "13:00" },
];

const STEP_NAMES = ["Acesso", "Loja", "Serviços e horários", "Revisar e enviar"];
const STEP_DESC = [
  "Responsável, e-mail e senha",
  "Empresa e endereço",
  "O que a loja faz e quando abre",
  "Termos e envio",
];
const TITLES: Record<number, [string, string]> = {
  1: [
    "Quem vai usar o sistema",
    "Esses dados servem para entrar no painel e para a UnionX falar com a loja.",
  ],
  2: ["Dados da loja", "Use os dados do CNPJ. A UnionX confere antes de aprovar."],
  3: [
    "Serviços e horários",
    "O motorista vê isso quando procura uma loja parceira.",
  ],
  4: [
    "Revise e envie",
    "Confira os dados. Depois de enviar, a loja aguarda a aprovação da UnionX.",
  ],
};

const minutes = (h: string) => {
  const [hh, mm] = h.split(":");
  return Number(hh) * 60 + Number(mm || 0);
};

function Caixa() {
  return (
    <span className="cad-caixa" aria-hidden="true">
      <CheckIcon size={12} strokeWidth={3.4} />
    </span>
  );
}

export default function SignUpPage() {
  const { mutate: registerCompany, isPending } = useRegisterCompany();
  const [step, setStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [alert, setAlert] = useState("");
  const [services, setServices] = useState<Record<string, boolean>>({});
  const [days, setDays] = useState<Day[]>(INITIAL_DAYS);
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [reading, setReading] = useState<"termos" | "priv" | null>(null);

  const v = (k: string) => values[k] ?? "";
  const F = (k: string, l: string, o: Partial<FieldDef> = {}): FieldDef => ({
    k,
    l,
    type: "text",
    req: true,
    w: "",
    ...o,
  });

  const GROUPS: Record<number, Group[]> = {
    1: [
      {
        titulo: "Responsável e acesso",
        olho: true,
        campos: [
          F("nome", "Nome do responsável", {
            ph: "Nome e sobrenome",
            ac: "name",
            msg: "Escreva o nome do responsável.",
            ok: (x) =>
              x.trim().split(/\s+/).length >= 2 || "Escreva nome e sobrenome.",
          }),
          F("zap", "WhatsApp", {
            w: "meia",
            ph: "(11) 90000-0000",
            im: "tel",
            type: "tel",
            ac: "tel-national",
            mask: MASK.zap,
            msg: "Escreva o WhatsApp com DDD.",
            ok: (x) =>
              [10, 11].includes(dig(x).length) ||
              "O WhatsApp precisa ter DDD e 8 ou 9 números.",
          }),
          F("email", "E-mail de acesso", {
            w: "meia",
            ph: "voce@sualoja.com.br",
            type: "email",
            im: "email",
            ac: "email",
            msg: "Escreva o e-mail.",
            ok: (x) =>
              EMAIL_REGEX.test(x.trim()) || "Esse e-mail não parece certo. Confira.",
          }),
          F("senha", "Senha", {
            w: "meia",
            type: showPassword ? "text" : "password",
            ac: "new-password",
            dica: "Mínimo de 8 caracteres, com letras e números.",
            msg: "Crie uma senha.",
            ok: (x) =>
              (x.length >= 8 && /[a-zA-Z]/.test(x) && /\d/.test(x)) ||
              "A senha precisa de 8 caracteres ou mais, com letras e números.",
          }),
          F("senha2", "Repita a senha", {
            w: "meia",
            type: showPassword ? "text" : "password",
            ac: "new-password",
            msg: "Repita a senha.",
            ok: (x) => x === v("senha") || "As senhas não são iguais.",
          }),
        ],
      },
    ],
    2: [
      {
        titulo: "Dados da empresa",
        campos: [
          F("cnpj", "CNPJ", {
            w: "meia",
            ph: "00.000.000/0000-00",
            im: "numeric",
            mask: MASK.cnpj,
            max: 18,
            msg: "Escreva o CNPJ.",
            ok: (x) => cnpjOk(x) || "CNPJ inválido. Confira os números.",
          }),
          F("fantasia", "Nome da loja (fantasia)", {
            w: "meia",
            ph: "Como o cliente conhece a loja",
            ac: "organization",
            msg: "Escreva o nome da loja.",
          }),
          F("razao", "Razão social", {
            ph: "Empresa Ltda",
            msg: "Escreva a razão social.",
          }),
        ],
      },
      {
        titulo: "Endereço",
        campos: [
          F("cep", "CEP", {
            w: "terco",
            ph: "00000-000",
            im: "numeric",
            ac: "postal-code",
            mask: MASK.cep,
            max: 9,
            msg: "Escreva o CEP.",
            ok: (x) => dig(x).length === 8 || "O CEP tem 8 números.",
          }),
          F("rua", "Rua", {
            w: "doisterco",
            ph: "Rua, avenida...",
            ac: "address-line1",
            msg: "Escreva a rua.",
          }),
          F("numero", "Número", {
            w: "terco",
            ph: "123",
            mask: MASK.num,
            max: 10,
            msg: "Escreva o número. Sem número? Use S/N.",
          }),
          F("comp", "Complemento", {
            w: "doisterco",
            ph: "Sala, galpão...",
            req: false,
            opc: true,
          }),
          F("bairro", "Bairro", { w: "terco", ph: "Centro", msg: "Escreva o bairro." }),
          F("cidade", "Cidade", {
            w: "terco",
            ph: "Campinas",
            ac: "address-level2",
            msg: "Escreva a cidade.",
          }),
          F("uf", "UF", {
            w: "terco",
            ph: "SP",
            ac: "address-level1",
            mask: MASK.uf,
            max: 2,
            msg: "Escreva a UF.",
            ok: (x) => UFS.includes(x) || "UF inválida. Ex.: SP.",
          }),
        ],
      },
      {
        titulo: "Presença digital",
        opc: true,
        campos: [
          F("redes", "Instagram ou rede social", {
            w: "meia",
            ph: "@sualoja",
            req: false,
          }),
          F("site", "Site da loja", {
            w: "meia",
            ph: "www.sualoja.com.br",
            im: "url",
            req: false,
          }),
        ],
      },
    ],
  };

  const fieldError = (f: FieldDef) => {
    const x = v(f.k);
    if (!x.trim()) return f.req ? (f.msg ?? "") : "";
    if (f.ok) {
      const r = f.ok(x);
      if (r !== true) return r;
    }
    return "";
  };

  const validate = (p: number) => {
    const e: Record<string, string> = {};
    (GROUPS[p] ?? [])
      .flatMap((g) => g.campos)
      .forEach((f) => {
        const m = fieldError(f);
        if (m) e[f.k] = m;
      });
    if (p === 3) {
      if (!SERVICES.some((s) => services[s.nome])) {
        e.serv = "Escolha pelo menos um serviço.";
      }
      const open = days.filter((d) => d.on);
      if (!open.length) e.dias = "Marque pelo menos um dia em que a loja abre.";
      open.forEach((d) => {
        if (!d.ini || !d.fim) e[`d-${d.id}`] = "Preencha os dois horários.";
        else if (minutes(d.fim) <= minutes(d.ini)) {
          e[`d-${d.id}`] = "A loja precisa fechar depois de abrir.";
        }
      });
    }
    if (p === 4) {
      if (!terms) e.termos = "Para continuar, aceite os Termos de uso.";
      if (!privacy) e.priv = "Para continuar, aceite a Política de privacidade.";
    }
    return e;
  };

  const goTo = (p: number) => {
    setStep(p);
    setErrors({});
    setAlert("");
    window.scrollTo(0, 0);
  };

  const focusError = () =>
    setTimeout(() => {
      const el =
        document.querySelector<HTMLElement>('.cad [aria-invalid="true"]') ??
        document.querySelector<HTMLElement>(".cad .cad-dia.erro .cad-switch") ??
        document.querySelector<HTMLElement>(".cad .cad-alerta");
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
      el?.focus({ preventScroll: true });
    }, 0);

  const submit = () => {
    const providedServiceIds = [
      ...new Set(
        SERVICES.filter((s) => services[s.nome] && s.id !== null).map(
          (s) => s.id as number,
        ),
      ),
    ].sort((a, b) => a - b);
    const phone = dig(v("zap"));
    registerCompany(
      {
        businessName: v("razao").trim(),
        legalName: v("razao").trim(),
        termsOfUseAccepted: terms,
        tradeName: v("fantasia").trim(),
        // O backend aceita no máximo 14 caracteres: envia só os dígitos do CNPJ.
        taxId: dig(v("cnpj")),
        email: v("email").trim(),
        password: v("senha"),
        socialMedia: v("redes").trim(),
        websiteUrl: v("site").trim(),
        responsibleName: v("nome").trim(),
        address: {
          postalCode: v("cep"),
          street: v("rua").trim(),
          number: Number(dig(v("numero"))) || 0,
          additionalInfo: v("comp").trim(),
          neighborhood: v("bairro").trim(),
          city: v("cidade").trim(),
          state: v("uf"),
        },
        phoneNumbers: phone
          ? [
              {
                countryCode: 55,
                nationalNumber: Number(phone),
                extension: 0,
                phoneNumber: `+55${phone}`,
              },
            ]
          : [],
        providedServiceIds,
        openingHours: days
          .filter((d) => d.on)
          .map((d) => ({
            day: d.dow,
            start: d.ini,
            end: d.fim,
            description: d.nome,
          })),
      },
      // Erros da API são exibidos pelo ErrorModal global (ver useRegisterAuth).
      {
        onSuccess: (created: { id?: string } | undefined) => {
          // Responsável: sem campo na API; fica no navegador para o Perfil da loja.
          const responsible = v("nome").trim();
          if (created?.id && responsible) {
            localStorage.setItem(
              `offline:${created.id}:responsible`,
              JSON.stringify(responsible),
            );
          }
          goTo(5);
        },
      },
    );
  };

  const advance = () => {
    const e = validate(step);
    const n = Object.keys(e).length;
    if (n) {
      setErrors(e);
      setAlert(
        n === 1
          ? "Falta 1 item. Confira o que está marcado em vermelho."
          : `Faltam ${n} itens. Confira o que está marcado em vermelho.`,
      );
      focusError();
      return;
    }
    if (step === 4) submit();
    else goTo(step + 1);
  };

  const clearError = (k: string) => {
    if (!errors[k]) return;
    const next = { ...errors };
    delete next[k];
    setErrors(next);
  };

  const setDay = (id: string, patch: Partial<Day>) => {
    setDays((list) => list.map((d) => (d.id === id ? { ...d, ...patch } : d)));
    clearError(`d-${id}`);
    if (patch.on) clearError("dias");
  };

  const shortcut = (ids: string[], ini: string, fim: string) => () => {
    setDays((list) =>
      list.map((d) => (ids.includes(d.id) ? { ...d, on: true, ini, fim } : d)),
    );
    const next = { ...errors };
    delete next.dias;
    days.forEach((d) => delete next[`d-${d.id}`]);
    setErrors(next);
  };

  const openDays = days
    .filter((d) => d.on)
    .map((d) => `${d.nome.replace("-feira", "")} ${d.ini}–${d.fim}`);
  const summary: { titulo: string; texto: string; step: number }[] = [
    {
      titulo: "Acesso",
      texto: [v("nome"), v("email"), v("zap")].filter(Boolean).join(" · "),
      step: 1,
    },
    {
      titulo: "Loja",
      texto: [
        v("fantasia"),
        `CNPJ ${v("cnpj")}`,
        [v("rua"), v("numero")].filter(Boolean).join(", "),
        `${v("cidade")}/${v("uf")}`,
      ].join(" · "),
      step: 2,
    },
    {
      titulo: "Serviços",
      texto: SERVICES.filter((s) => services[s.nome])
        .map((s) => s.nome)
        .join(", "),
      step: 3,
    },
    { titulo: "Horários", texto: openDays.join(" · "), step: 3 },
  ];

  const renderField = (f: FieldDef) => {
    const err = errors[f.k] ?? "";
    return (
      <div key={f.k} className={`cad-campo ${f.w ?? ""}`}>
        <label htmlFor={`cad-${f.k}`}>
          {f.l}
          {f.req && (
            <span className="cad-req" aria-hidden="true">
              {" "}
              *
            </span>
          )}
          {f.opc && <span className="cad-opc"> (opcional)</span>}
        </label>
        <input
          id={`cad-${f.k}`}
          name={f.k}
          type={f.type}
          value={v(f.k)}
          placeholder={f.ph}
          inputMode={f.im}
          autoComplete={f.ac ?? "off"}
          maxLength={f.max ?? 120}
          aria-required={f.req || undefined}
          aria-invalid={err ? true : false}
          aria-describedby={`cad-${f.k}-msg`}
          onChange={(e) => {
            const x = f.mask ? f.mask(e.target.value) : e.target.value;
            setValues((old) => ({ ...old, [f.k]: x }));
            clearError(f.k);
          }}
        />
        {f.dica && <span className="cad-dica">{f.dica}</span>}
        <span className="cad-msg" id={`cad-${f.k}-msg`}>
          {err}
        </span>
      </div>
    );
  };

  const checkbox = (
    id: "termos" | "priv",
    checked: boolean,
    toggle: () => void,
    text: string,
    link: string,
  ) => (
    <div className="cad-aceite" key={id}>
      <button
        type="button"
        role="checkbox"
        className="cad-check"
        aria-checked={checked}
        aria-invalid={errors[id] ? true : false}
        aria-labelledby={`cad-${id}-txt`}
        onClick={() => {
          toggle();
          clearError(id);
        }}
      >
        <Caixa />
      </button>
      <span className="cad-atxt">
        <span id={`cad-${id}-txt`}>{text}</span>{" "}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setReading(id);
          }}
        >
          {link}
        </a>
      </span>
      <span className="cad-msg">{errors[id] ?? ""}</span>
    </div>
  );

  let content: ReactNode;
  if (step === 5) {
    content = (
      <section className="cad-fim" role="status" tabIndex={-1}>
        <span className="cad-fim-ico">
          <svg
            width="34"
            height="34"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
        </span>
        <span className="cad-selo">AGUARDANDO APROVAÇÃO</span>
        <h2>Cadastro enviado</h2>
        <p>
          Recebemos o cadastro da <strong>{v("fantasia") || "sua loja"}</strong>.
          Agora a equipe UnionX confere os dados e aprova a loja.
        </p>
        <ol className="cad-depois">
          <li>
            <span className="n">1</span>
            <span>A UnionX confere o CNPJ e os dados da loja.</span>
          </li>
          <li>
            <span className="n">2</span>
            <span>
              Com a loja aprovada, você entra com{" "}
              <strong>{v("email") || "o e-mail cadastrado"}</strong> e a senha
              que criou.
            </span>
          </li>
          <li>
            <span className="n">3</span>
            <span>Até lá, o acesso ao painel fica bloqueado.</span>
          </li>
        </ol>
        <Link to="/sign-in" className="cad-btn cad-pri">
          Voltar para o login
        </Link>
      </section>
    );
  } else {
    content = (
      <form
        className="cad-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          advance();
        }}
      >
        <div className="cad-topo">
          <span className="cad-etapa">Etapa {step} de 4</span>
          <div
            className="cad-barra"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={4}
            aria-valuenow={step}
            aria-label="Progresso do cadastro"
          >
            <span style={{ width: `${step * 25}%` }} />
          </div>
          <h2>{TITLES[step][0]}</h2>
          <p>{TITLES[step][1]}</p>
        </div>

        {alert && Object.keys(errors).length > 0 && (
          <div className="cad-alerta" role="alert">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.4}
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7.5v5.5M12 16.5h.01" />
            </svg>
            <span>{alert}</span>
          </div>
        )}

        {(GROUPS[step] ?? []).map((g) => (
          <fieldset className="cad-grupo" key={g.titulo}>
            <legend>
              {g.titulo}
              {g.opc && <span className="cad-opc"> · opcional</span>}
            </legend>
            <div className="cad-grade">{g.campos.map(renderField)}</div>
            {g.olho && (
              <button
                type="button"
                className="cad-olho"
                aria-pressed={showPassword}
                onClick={() => setShowPassword(!showPassword)}
              >
                <Caixa />
                Mostrar senha
              </button>
            )}
          </fieldset>
        ))}

        {step === 3 && (
          <>
            <fieldset className="cad-grupo">
              <legend>
                Serviços que a loja faz
                <span className="cad-req" aria-hidden="true">
                  {" "}
                  *
                </span>
              </legend>
              <span className="cad-dica">
                Toque para marcar. Escolha pelo menos um.
              </span>
              <div
                className="cad-chips"
                role="group"
                aria-label="Serviços que a loja faz"
                aria-describedby="cad-serv-msg"
              >
                {SERVICES.map((s) => (
                  <button
                    key={s.nome}
                    type="button"
                    className="cad-chip"
                    aria-pressed={!!services[s.nome]}
                    onClick={() => {
                      setServices((old) => ({ ...old, [s.nome]: !old[s.nome] }));
                      clearError("serv");
                    }}
                  >
                    <Caixa />
                    {s.nome}
                  </button>
                ))}
              </div>
              <span className="cad-msg" id="cad-serv-msg">
                {errors.serv ?? ""}
              </span>
            </fieldset>
            <fieldset className="cad-grupo">
              <legend>
                Dias e horários
                <span className="cad-req" aria-hidden="true">
                  {" "}
                  *
                </span>
              </legend>
              <div className="cad-atalhos">
                <span className="cad-dica">Atalho:</span>
                <button
                  type="button"
                  className="cad-mini"
                  onClick={shortcut(["seg", "ter", "qua", "qui", "sex"], "08:00", "18:00")}
                >
                  Seg a sex, 08:00 às 18:00
                </button>
                <button
                  type="button"
                  className="cad-mini"
                  onClick={shortcut(["sab"], "08:00", "13:00")}
                >
                  + Sábado, 08:00 às 13:00
                </button>
              </div>
              <div className="cad-dias">
                {days.map((d) => {
                  const err = errors[`d-${d.id}`];
                  return (
                    <div
                      key={d.id}
                      className={`cad-dia ${d.on ? "on" : ""} ${err ? "erro" : ""}`}
                    >
                      <button
                        type="button"
                        role="switch"
                        className="cad-switch"
                        aria-checked={d.on}
                        aria-label={`${d.nome} aberto`}
                        onClick={() => setDay(d.id, { on: !d.on })}
                      >
                        <span />
                      </button>
                      <span className="cad-dnome">{d.nome}</span>
                      {d.on ? (
                        <span className="cad-horas">
                          <label className="cad-oculto" htmlFor={`cad-${d.id}-ini`}>
                            {d.nome}, abre às
                          </label>
                          <input
                            id={`cad-${d.id}-ini`}
                            type="time"
                            step={1800}
                            value={d.ini}
                            onChange={(e) => setDay(d.id, { ini: e.target.value })}
                          />
                          <span>às</span>
                          <label className="cad-oculto" htmlFor={`cad-${d.id}-fim`}>
                            {d.nome}, fecha às
                          </label>
                          <input
                            id={`cad-${d.id}-fim`}
                            type="time"
                            step={1800}
                            value={d.fim}
                            onChange={(e) => setDay(d.id, { fim: e.target.value })}
                          />
                        </span>
                      ) : (
                        <span className="cad-fechado">Fechado</span>
                      )}
                      {err && <span className="cad-msg cad-dmsg">{err}</span>}
                    </div>
                  );
                })}
              </div>
              <span className="cad-msg">{errors.dias ?? ""}</span>
            </fieldset>
          </>
        )}

        {step === 4 && (
          <>
            <section
              className="cad-grupo cad-revisao"
              aria-label="Resumo do cadastro"
            >
              {summary.map((r) => (
                <div className="cad-rlinha" key={r.titulo}>
                  <span className="cad-rtit">{r.titulo}</span>
                  <span className="cad-rtxt">{r.texto}</span>
                  <a
                    href="#"
                    className="cad-reditar"
                    onClick={(e) => {
                      e.preventDefault();
                      goTo(r.step);
                    }}
                  >
                    Editar
                  </a>
                </div>
              ))}
            </section>
            <fieldset className="cad-grupo">
              <legend>
                Termos
                <span className="cad-req" aria-hidden="true">
                  {" "}
                  *
                </span>
              </legend>
              {checkbox(
                "termos",
                terms,
                () => setTerms(!terms),
                "Li e aceito os Termos de uso da loja parceira.",
                "Ler os termos",
              )}
              {checkbox(
                "priv",
                privacy,
                () => setPrivacy(!privacy),
                "Li e aceito a Política de privacidade.",
                "Ler a política",
              )}
            </fieldset>
          </>
        )}

        <div className="cad-acoes">
          {step === 1 ? (
            <Link to="/sign-in" className="cad-btn cad-sec">
              Já tenho conta
            </Link>
          ) : (
            <button
              type="button"
              className="cad-btn cad-sec"
              onClick={() => goTo(Math.max(1, step - 1))}
            >
              Voltar
            </button>
          )}
          <button type="submit" className="cad-btn cad-pri" disabled={isPending}>
            {isPending ? "Enviando..." : step === 4 ? "Enviar cadastro" : "Continuar"}
            {isPending ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.6}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            )}
          </button>
        </div>
        <p className="cad-nota">
          <span className="cad-req">*</span> Campo obrigatório.
        </p>
      </form>
    );
  }

  return (
    <div className="cad">
      <aside className="cad-lado">
        <BrandLogo className="cad-logo text-brand-light" />
        <div className="cad-intro">
          <h1>Cadastre sua loja</h1>
          <p>
            Leva poucos minutos. Depois de enviado, a equipe UnionX confere os
            dados e libera o acesso.
          </p>
        </div>
        <ol className="cad-passos" aria-label="Etapas do cadastro">
          {STEP_NAMES.map((nome, i) => {
            const n = i + 1;
            const done = n < step;
            const current = n === step;
            return (
              <li
                key={nome}
                className={done ? "feito" : current ? "atual" : ""}
                aria-current={current ? "step" : undefined}
              >
                <span className="cad-bola">{done ? "✓" : n}</span>
                <span className="cad-pnome">
                  <strong>{nome}</strong>
                  <small>{STEP_DESC[i]}</small>
                </span>
              </li>
            );
          })}
        </ol>
        <span className="cad-rodape">Um produto UnionX</span>
      </aside>

      <main className="cad-main">{content}</main>

      {reading && (
        <div
          className="fu-fundo"
          onClick={(e) => e.target === e.currentTarget && setReading(null)}
        >
          <div
            className="fu-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cad-doc-tit"
            style={{ maxWidth: 880 }}
          >
            <div className="fu-mtopo">
              <h2 id="cad-doc-tit">
                {reading === "termos" ? "Termos de uso" : "Política de privacidade"}
              </h2>
              <button
                type="button"
                className="fu-x"
                aria-label="Fechar"
                onClick={() => setReading(null)}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            <div style={{ maxHeight: "65vh", overflowY: "auto", borderRadius: 12 }}>
              {reading === "termos" ? <TermsOfUse /> : <PrivacyPolicies />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
