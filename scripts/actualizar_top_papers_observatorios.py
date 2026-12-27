"""Actualiza mensualmente el Top 5 Global + Top 5 Perú de artículos científicos
por cada uno de los 6 observatorios de Apocuna Hub.

Observatorios cubiertos (60 artículos únicos en total = 6 × (5 global + 5 peru)):
  - fen              — El Niño y Gestión del Riesgo de Desastres
  - seguridad        — Seguridad Ciudadana y Crimen Organizado
  - salud            — Salud Pública, Sistemas de Salud y Sanidad
  - conflictividad   — Conflictividad Social, Extractivismo y Territorio
  - integridad       — Integridad Pública, Justicia y Contrataciones del Estado
  - infraestructura  — Infraestructura Pública, Transporte y Conectividad

Consulta OpenAlex API (`https://api.openalex.org/works`) y complementa/enriquece
con Crossref API (`https://api.crossref.org/works`) filtrando estrictamente:
  - Últimos 2 años (`from_publication_date:<hoy - 2 años>`, `to_publication_date:<hoy>`).
  - Tipo `article`, revistas académicas (`primary_location.source.type:journal`),
    idiomas `es|en|pt`, `cited_by_count:>0`.
  - Subcampos verificados contra https://api.openalex.org/subfields:
      * Global: Ciencia Política, Políticas Públicas, Administración Pública,
                Sociología Política, Política Ambiental (y Economía/Derecho/Transporte
                cuando es el eje directo del observatorio).
      * Perú:   Ciencias Sociales, Economía, Derecho Público, Desarrollo, Planificación,
                Transporte y Salud Pública/Políticas de Salud (estrictamente no clínico).
  - Cero duplicidades por DOI normalizado y título normalizado entre `global` y `peru`,
    entre los 6 observatorios y contra `data/generated/academico.json`.
  - En cada bloque de 5 artículos, orden estricto por `cited_by_count:desc`.

Salida: `data/generated/observatorios_top_papers.json`
"""

from __future__ import annotations

import argparse
import html
import json
import math
import os
import re
import sys
import time
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

import requests

ROOT = Path(__file__).resolve().parent.parent
GEN_DIR = ROOT / "data" / "generated"
ACADEMICO_FILE = GEN_DIR / "academico.json"
OUT_FILE = GEN_DIR / "observatorios_top_papers.json"

OPENALEX_WORKS_URL = "https://api.openalex.org/works"
CROSSREF_WORKS_URL = "https://api.crossref.org/works"

USER_AGENT_BASE = "ApocunaBot/1.0 (+https://github.com/Dase1nn/Apocuna)"
REQUEST_TIMEOUT = 25
MAX_ABSTRACT_LEN = 320
TOP_N_PER_BUCKET = 5
MAX_RETRIES = 4

# Subfield IDs verificados directamente contra https://api.openalex.org/subfields
OPENALEX_DISCIPLINAS: dict[str, str] = {
    "3320": "Political Science and International Relations",
    "3312": "Sociology and Political Science",
    "3321": "Public Administration",
    "2308": "Management, Monitoring, Policy and Law",
    "2002": "Economics and Econometrics",
    "2000": "General Economics, Econometrics and Finance",
    "3308": "Law",
    "3303": "Development",
    "3305": "Geography, Planning and Development",
    "3313": "Transportation",
    "3322": "Urban Studies",
    "2739": "Public Health, Environmental and Occupational Health",
    "3304": "Education",
    "1405": "Management of Technology and Innovation",
    "3317": "Demography",
}

CORE_GLOBAL_SUBFIELDS = {"3320", "3312", "3321", "2308"}
PERU_SOCIAL_SUBFIELDS = {
    "3320",
    "3312",
    "3321",
    "2308",
    "2002",
    "2000",
    "3308",
    "3303",
    "3305",
    "3313",
    "3322",
}

DOI_RE = re.compile(r"^10\.\d{4,9}/\S+$", re.I)
TAG_RE = re.compile(r"<[^>]+>")
NON_ALNUM_RE = re.compile(r"[^a-z0-9áéíóúüñ]+", re.I)

# Repositorios, preprints y revistas de baja calidad / mega-revistas / granjas de citas
REJECTED_SOURCES_RE = re.compile(
    r"(zenodo|ssrn|osf|arxiv|preprint|research square|authorea|medrxiv|biorxiv|"
    r"research consortium archive|figshare|philpapers|hal\s|repec|mpra|"
    r"hidroponik|al ghazali|arac[êe]|ilmu pertanian|jurnal pendidikan|pendidikan|"
    r"jurnal ilmu|jurnal ilmiah|jejaring administrasi|jejak digital|multidisiplin|"
    r"international journal of sciences and|ni[ñn]ez y juventud|"
    r"journal of ecohumanism|migration letters|remittances review|cureus|"
    r"ciencia latina|polo del conocimiento|dominio de las ciencias|latam revista|"
    r"impulso,\s*revista de administraci|transdigital|sapienza:\s*international journal|"
    r"arandu utic|gestio et productio|estudios y perspectivas revista cient|"
    r"concordia\.?$|noesis\.\s*revista electr|jurnal kesmas|malaysian journal of public health|"
    r"edelweiss applied science|international journal of academic and|"
    r"journal of administrative and social|journal of computer science and techno|"
    r"lex localis|revista de ciencia e investigaci[oó]n en defensa|"
    r"international journal of business and social|international journal of business and economics|"
    r"environmental research and ecotoxicity|veritas et scientia|perspectivas sociales y|"
    r"revista brasileira de pol[ií]ticas p[uú]blicas|open public health journal|"
    r"educational process international|revista eletr[oô]nica de direito processu|"
    r"tem journal|working paper|bulletin of|proceedings|conference|"
    r"revista internacional de investigaci[oó]n en ciencias sociales|"
    r"methodsx|solo universal journal of islamic|islamic education|prohominum|"
    r"topoi|current directions in psychological|"
    r"revista internacional de doctrina)",
    re.I,
)

# Filtra títulos en indonesio/malayo mal etiquetados en OpenAlex como en|es|pt
REJECTED_TITLE_LANG_RE = re.compile(
    r"\b(pemerintah|pemerintahan|strategi pemerintah|ketahanan pangan|daerah|kebijakan|"
    r"masyarakat|dampak|dalam mewujudkan|pertambangan|wilayah|pengelolaan|lingkungan|"
    r"transformasi|pelayanan publik|menuju|sebagai|instrumen|aksesibilitas|hukum|pidana|"
    r"analisis|implementasi|kualitas|negara|pencegahan|korupsi|pembangunan|ekonomi|"
    r"kinerja|pengaruh|peran|pengembangan|tata kelola|kabupaten|kota|desa|provinsi)\b",
    re.I,
)

# Señales de política pública, gobernanza, derecho público y administración pública
POLICY_SIGNAL_RE = re.compile(
    r"\b(policy|policies|pol[ií]tica|pol[ií]ticas|governance|gobernanza|government|gobierno|"
    r"public administration|administraci[oó]n p[uú]blica|state|estado|institutional|institucional|"
    r"regulation|regulaci[oó]n|regulatory|accountability|democratic|democracia|bureaucracy|"
    r"public sector|decentralization|descentralizaci[oó]n|municipal|subnational|framework|"
    r"implementation|reform|reforma|legitimacy|protest|protesta|oversight|fiscal|equity|"
    r"cooperation|treaty|sendai|early warning|decision.making|participatory|stakeholder|"
    r"public investment|inversi[oó]n p[uú]blica|political economy|econom[ií]a pol[ií]tica|"
    r"public procurement|contrataci[oó]n|contrataciones|control gubernamental|rule of law|"
    r"judicial|justicia|transparencia|transparency|public health|salud p[uú]blica)\b",
    re.I,
)

LATAM_SIGNAL_RE = re.compile(
    r"\b(peru|per[uú]|peruvian|lima|andes|andean|andino|latin america|am[eé]rica latina|"
    r"latinoam[eé]rica|south america|sudam[eé]rica|bolivia|ecuador|colombia|chile|mexico|m[eé]xico|"
    r"brazil|brasil|argentina|central america|caribbean)\b",
    re.I,
)

PERU_TITLE_RE = re.compile(
    r"\b(per[uú]|peruvian|peruano|peruana|peruanos|peruanas|lima|callao|chancay|"
    r"piura|tumbes|lambayeque|la libertad|trujillo|arequipa|cusco|cuzco|puno|"
    r"loreto|iquitos|ucayali|pucallpa|[aá]ncash|cajamarca|jun[ií]n|huancayo|"
    r"huancavelica|apur[ií]mac|las bambas|t[ií]a mar[ií]a|moquegua|tacna|ica|"
    r"san mart[ií]n|ayacucho|hu[aá]nuco|pasco|amazonas|madre de dios|utcubamba|"
    r"chili river|r[ií]o chili|minsa|essalud|indeci|cenepred|senamhi|osce|oece|"
    r"seace|contralor[ií]a|ositran|osiptel|pronautel|pronatel|sunass|oe[f]a|"
    r"pnp|defensor[ií]a del pueblo|seguro integral de salud|internet para todos|"
    r"congreso de la rep[uú]blica|peruvian andes|andes peruanos)\b",
    re.I,
)

PERU_ABS_RE = re.compile(
    r"\b(per[uú]|peruvian|peruano|peruana|lima metropolitan|metropolitan lima|"
    r"government of peru|gobierno del per[uú]|state of peru|estado peruano|"
    r"peruvian government|peruvian state|peruvian regions|regiones del per[uú]|"
    r"peruvian municipalities|municipalidades del per[uú]|minsa|essalud|indeci|"
    r"cenepred|senamhi|contralor[ií]a general|osce|oece|seace|ositran|osiptel|"
    r"seguro integral de salud|congreso del per[uú]|poder judicial del per[uú]|"
    r"ministerio p[uú]blico del per[uú]|chancay|las bambas|t[ií]a mar[ií]a)\b",
    re.I,
)

OTHER_COUNTRY_TITLE_RE = re.compile(
    r"\b(ecuador|ecuatoriano|ecuatoriana|paraguay|paraguayo|bolivia|boliviano|"
    r"colombia|colombiano|colombian|colombian andes|chile|chileno|chilean|"
    r"argentina|argentino|brazil|brasil|brazilian|mexico|m[eé]xico|mexican|"
    r"ghana|kenya|nigeria|india|indian|china|chinese|indonesia|indonesian|"
    r"vietnam|malaysia|pakistan|bangladesh|ethiopia|tanzania|uganda|europe|"
    r"united states|u\.s\.|turkey|türkiye|iran|iraq|russia|ukraine|spain|españa|"
    r"portugal|italy|france|germany|japan|philippines|nepal|canada|australia|"
    r"south africa|zimbabwe|morocco|egypt|tunisia|jordan|venezuela|uruguay|"
    r"costa rica|guatemala|honduras|el salvador|panama|panam[aá]|dominican)\b",
    re.I,
)

# Rechazo explícito de medicina clínica pura, geología, biología molecular, ML puro, etc.
COMMON_EXCLUDE_RE = re.compile(
    r"(\bretracted\b|\bretraction\b|\berratum\b|\bcorrigendum\b|"
    r"random forest|xgboost|shap\s|deep learning|convolutional neural|machine learning|"
    r"llm\s|large language model|digital twin|immersive|remote sensing only|"
    r"molecular|genomic|protein|in vitro|mice\b|rat model|zebrafish|biomarker|"
    r"randomized clinical trial|double-blind|surgery|surgical|carcinoma|tumor|"
    r"cancer patient|pediatric patient|obstetric|neonatal|psychotherap|"
    r"pitahaya|crop suitability|soil mechanics|seismic waveform|stratigraph|"
    r"electrolyte|catalyst|flotation|metallurgy|battery chemistry|phubbing|nomophobia|"
    r"curriculum|course on global warming|nursing student|future health professionals|"
    r"bibliometric review of|bibliometric analysis of)",
    re.I,
)

OBSERVATORIOS_CONFIG: list[dict[str, Any]] = [
    {
        "slug": "fen",
        "nombre": "El Niño y Gestión del Riesgo de Desastres",
        "global_subfields": "3320|3321|3312|2308",
        "peru_subfields": "3320|3321|3312|2308|2002|2000|3308|3303|3305|3322",
        "global_queries": [
            'title_and_abstract.search:(("El Niño" OR ENSO OR "disaster risk" OR "disaster governance" OR "flood risk" OR "emergency management" OR "gestión del riesgo") AND ("Latin America" OR "América Latina" OR policy OR governance OR institutional))',
            'title_and_abstract.search:("disaster risk reduction" OR "disaster governance" OR "disaster risk management" OR "climate adaptation policy" OR "early warning system" OR "flood governance")',
            'title_and_abstract.search:(("El Niño" OR ENSO) AND (governance OR policy OR disaster OR vulnerability))',
        ],
        "peru_queries": [
            'title.search:((Peru OR Perú OR Peruvian OR Lima OR Piura OR Arequipa OR Cusco OR Andes OR Utcubamba) AND ("El Niño" OR ENSO OR disaster OR desastre OR flood OR flooding OR inundación OR "risk management" OR "gestión del riesgo" OR drought OR sequía OR landslide OR huaico OR hazard OR resilience OR resiliencia))',
            'title_and_abstract.search:((Peru OR Perú OR Peruvian) AND ("disaster risk" OR "gestión del riesgo" OR "El Niño" OR ENSO OR flood OR inundation OR landslide OR INDECI OR CENEPRED OR "climate adaptation") AND (policy OR governance OR resilience OR community OR institutional OR gestión))',
        ],
        "require_re": re.compile(
            r"(el ni[ñn]o|enso|disaster|desastre|em-dat|flood|inundaci|inundation|hazard|sendai|"
            r"early warning|alerta temprana|emergency management|emergencia|climate adaptation|"
            r"resilience|resiliencia|riesgo de desastre|landslide|drought|sequ[ií]a|"
            r"water security|hydrosocial|risk governance|risk reduction|huaico)",
            re.I,
        ),
        "exclude_re": re.compile(
            r"(geotechnical|susceptibility prediction|landslides in a changing world|"
            r"explosive eruptions|earth sciences|earthquake-induced landslide hazard|"
            r"soil dynamics|hydrodynamic model|mental wellbeing|phone policies|"
            r"ai swarms|disinformation|labeling ai|ocean equity|fisheries|tourism|"
            r"ecocide|repsol|oil spill|food system resilience|cold wave disasters|"
            r"global perspective on cold wave|chilean|colombian andes|"
            r"green corridor along the chili river|web application for.*forecast|"
            r"geospatial landslide risk mapping using ahp)",
            re.I,
        ),
        "boost_re": re.compile(
            r"(sendai|governance|gobernanza|policy|pol[ií]tica|early warning|reduction|"
            r"emergency management|adaptive|resilience|public administration|peru|"
            r"latin america|em-dat|institutional|risk management|preparedness|inundation|"
            r"flood|el ni[ñn]o|enso|hydrosocial|water security)",
            re.I,
        ),
        "crossref_peru_query": "Peru disaster risk governance flood resilience El Nino",
    },
    {
        "slug": "seguridad",
        "nombre": "Seguridad Ciudadana y Crimen Organizado",
        "global_subfields": "3320|3321|3312",
        "peru_subfields": "3320|3321|3312|2308|2002|2000|3308|3303|3305|3322",
        "global_queries": [
            'title_and_abstract.search:(("citizen security" OR "seguridad ciudadana" OR "criminal governance" OR "organized crime" OR "public security" OR "extortion" OR "policing") AND ("Latin America" OR "América Latina" OR Colombia OR Mexico OR Brazil OR Chile OR El Salvador))',
            'title_and_abstract.search:("criminal governance" OR "organized crime" OR "citizen security" OR "public security policy" OR "police oversight" OR "legitimacy-based policing" OR "gangs" OR "homicide")',
            'title_and_abstract.search:("extortion" OR "crime prevention" OR "prisons" OR "penal policy" OR "policing" OR "violencia armada") AND (governance OR policy OR state OR democracy)',
        ],
        "peru_queries": [
            'title.search:((Peru OR Perú OR Peruvian OR Lima OR Callao) AND (crime OR crimen OR criminalidad OR extortion OR extorsión OR security OR seguridad OR police OR policía OR gang OR homicide OR homicidio OR prison OR penal OR violencia OR criminal))',
            'title_and_abstract.search:((Peru OR Perú OR Peruvian) AND ("citizen security" OR "seguridad ciudadana" OR "criminal governance" OR "organized crime" OR "crimen organizado" OR "extortion" OR "extorsión" OR "policing" OR "política criminal" OR "trata de personas" OR "prisons"))',
        ],
        "require_re": re.compile(
            r"(citizen security|seguridad ciudadana|criminal governance|gobernanza criminal|"
            r"organized crime|crimen organizado|criminalidad|public security|seguridad p[uú]blica|"
            r"policing|police|polic[ií]|extortion|extorsi[oó]n|homicide|homicidio|gangs?|"
            r"pandillas?|narco|drug trafficking|organized violence|crime|delito|prison|penal|"
            r"pol[ií]tica criminal|inseguridad|law enforcement|trata de personas|illegal economy|"
            r"criminal miner|violence)",
            re.I,
        ),
        "exclude_re": re.compile(
            r"(pregnancy-associated|maternal|suicide|drug overdose|obstetric|clinical|"
            r"prosocial religions|folk-technologies|mutual policing|algorithmic management|"
            r"workplace|environmental protest|climate protest|bangladesh nationalist|"
            r"sexual assault|cancer|cardiac|pediatric|psychotherap|ecocide|repsol|"
            r"water security|hydrosocial|mobile application based on kdd|"
            r"corte interamericana|violencia de g[eé]nero en la jurisprudencia|"
            r"arts-based participatory|long shadow of conflict on human capital|"
            r"urban agriculture|artificial intelligence in law enforcement)",
            re.I,
        ),
        "boost_re": re.compile(
            r"(criminal governance|latin america|am[eé]rica latina|peru|policing|oversight|"
            r"legitimacy|organized crime|gangs|state|policy|governance|citizen security|"
            r"criminology|extortion|violence|criminalidad|seguridad ciudadana|pol[ií]tica criminal)",
            re.I,
        ),
        "crossref_peru_query": "Peru organized crime extortion citizen security policy policing",
    },
    {
        "slug": "salud",
        "nombre": "Salud Pública, Sistemas de Salud y Sanidad",
        "global_subfields": "3320|3321|3312",
        "peru_subfields": "3320|3321|3312|2308|2002|2000|3308|3303|3305|3322|2739",
        "global_queries": [
            'title_and_abstract.search:(("health policy" OR "health governance" OR "health system" OR "universal health" OR "política de salud" OR "sistema de salud") AND ("Latin America" OR "América Latina" OR WHO OR pandemic OR governance OR reform))',
            'title_and_abstract.search:("health policy" OR "health governance" OR "global health governance" OR "pandemic governance" OR "universal health coverage" OR "health system resilience" OR "health systems")',
            'title_and_abstract.search:(("public health" OR "WHO" OR "World Health Organization" OR "sanitary") AND (policy OR governance OR sovereignty OR financing OR equity OR reform))',
        ],
        "peru_queries": [
            'title.search:((Peru OR Perú OR Peruvian OR Lima) AND ("health policy" OR "health system" OR "public health" OR "salud pública" OR "sistema de salud" OR "health governance" OR "health insurance" OR "seguro de salud" OR "Seguro Integral de Salud" OR "cobertura" OR "health equity" OR "health reform" OR MINSA OR EsSalud OR "primary health" OR "atención primaria" OR "medical oxygen" OR "social protection" OR "health research"))',
            'title_and_abstract.search:((Peru OR Perú OR Peruvian) AND ("health policy" OR "health system" OR "universal health" OR "health insurance" OR "health financing" OR "política de salud" OR "sistema de salud" OR "Seguro Integral de Salud" OR MINSA OR EsSalud OR "primary health care" OR "atención primaria" OR "social protection policies"))',
        ],
        "require_re": re.compile(
            r"(health policy|pol[ií]tica[s]? de salud|health governance|gobernanza en salud|"
            r"health system|sistema[s]? de salud|universal health|cobertura universal|"
            r"public health|salud p[uú]blica|pandemic governance|global health|salud global|"
            r"health emergenc|emergencia[s]? sanitaria|social determinant[s]? of health|"
            r"who\b|world health organization|oms\b|ops\b|paho\b|health reform|reforma de salud|"
            r"health equity|sanidad|health financing|financiamiento.*salud|health insurance|"
            r"seguro de salud|seguro integral de salud|primary health|atenci[oó]n primaria|"
            r"medical oxygen|social protection policies|health research portfolio|"
            r"public health system|cobertura prestacional|healthcare utilization)",
            re.I,
        ),
        "exclude_re": re.compile(
            r"(delphi|scoping review|systematic review of.*drug|clinical trial|randomized trial|"
            r"school phone|mental wellbeing|nursing|nurses|curriculum|course on global warming|"
            r"psychological impacts of climate|spiritual grounds|indonesian women|"
            r"cancer|surgery|surgical|biomarker|protein|gene\b|genomic|in vitro|"
            r"pakistan.*feminist|disaster risk reduction in africa|digital labour|"
            r"data workers|artificial intelligence in latin america|pollution transfer|"
            r"yangtze river|testing an experimental vaccine|mass gatherings|"
            r"occupational health and safety management|competencias laborales|"
            r"criminalidad organizada|fus[ií][oó]n de los procesos de identidad)",
            re.I,
        ),
        "boost_re": re.compile(
            r"(health policy|health system|health governance|global health|who\b|world health|"
            r"universal health|pandemic|financing|equity|latin america|peru|governance|"
            r"reform|cooperation|sovereignty|misinformation|trust|public administration|"
            r"health insurance|seguro integral|political economy|social protection)",
            re.I,
        ),
        "crossref_peru_query": "Peru health system policy insurance financing MINSA SIS",
    },
    {
        "slug": "conflictividad",
        "nombre": "Conflictividad Social, Extractivismo y Territorio",
        "global_subfields": "3320|3321|3312|2308",
        "peru_subfields": "3320|3321|3312|2308|2002|2000|3308|3303|3305|3322",
        "global_queries": [
            'title_and_abstract.search:(("social conflict" OR "mining conflict" OR "socio-environmental" OR "extractivism" OR "conflicto social" OR "conflictividad" OR "environmental protest") AND ("Latin America" OR "América Latina" OR Andes OR Chile OR Colombia OR Bolivia OR Ecuador))',
            'title_and_abstract.search:("mining conflict" OR "mining conflicts" OR "extractivism" OR "socio-environmental conflict" OR "socio-ecological" OR "green colonialism" OR "resource governance" OR "environmental protest" OR "social conflict")',
            'title_and_abstract.search:(("lithium" OR "mining" OR "extractive") AND (conflict OR protest OR governance OR resistance OR community OR "Latin America"))',
        ],
        "peru_queries": [
            'title.search:((Peru OR Perú OR Peruvian OR Andes OR "Las Bambas" OR Cajamarca OR Puno OR Apurímac OR "Madre de Dios") AND ("social conflict" OR "mining conflict" OR "conflicto" OR "conflictos" OR extractivism OR extractivismo OR "socio-environmental" OR socioambiental OR mining OR minería OR "canon minero" OR protest OR protesta OR indigenous OR indígena OR "water governance" OR extractive OR formalization OR formalización))',
            'title_and_abstract.search:((Peru OR Perú OR Peruvian) AND ("social conflict" OR "conflicto social" OR "mining conflict" OR "extractivism" OR "socio-environmental" OR "canon minero" OR "small-scale and artisanal mining" OR "informal mining" OR "indigenous peoples"))',
        ],
        "require_re": re.compile(
            r"(social conflict|conflicto[s]? social|conflictividad|mining conflict|"
            r"socio-environmental|socioambiental|socio-ecological|socioecol[oó]g|"
            r"extractivism|extractivismo|extraction frontier|extractive|extractive industries|"
            r"resource governance|environmental protest|protesta ambiental|estallido social|"
            r"lithium|litio|mineral|mining|miner[ií]a|canon minero|green colonialism|"
            r"water governance|territorial conflict|land conflict|indigenous|ind[ií]gena|"
            r"collective action|acci[oó]n colectiva|infrastructure conflict|protest|"
            r"artisanal and small-scale|formalization)",
            re.I,
        ),
        "exclude_re": re.compile(
            r"(islam nusantara|pendidikan|fiqh|juvenil.*revisi[oó]n|blue commons|fisheries|"
            r"new zealand|central asia|corporate sustainability report|esg score|"
            r"marketing|tourism|hotel|supply chain optimization|algorithm|battery chemistry|"
            r"electrolyte|catalyst|metallurgy|flotation|post-war|ukraine.*forest|nature recovery|"
            r"revegetation|landscape controls on water availability|ghana|"
            r"colonial labor institutions|why gen-z is rising|ecotoxicity)",
            re.I,
        ),
        "boost_re": re.compile(
            r"(mining conflict|extractivism|latin america|am[eé]rica latina|peru|andes|"
            r"chile|colombia|bolivia|ecuador|socio-environmental|socio-ecological|protest|"
            r"governance|resource|green colonialism|estallido|lithium|ejatlas|indigenous|"
            r"canon minero|conflicto|social conflict|formalization)",
            re.I,
        ),
        "crossref_peru_query": "Peru mining conflict social conflict extractivism governance indigenous",
    },
    {
        "slug": "integridad",
        "nombre": "Integridad Pública, Justicia y Contrataciones del Estado",
        "global_subfields": "3320|3321|3312|3308|2002",
        "peru_subfields": "3320|3321|3312|2308|2002|2000|3308|3303|3305|3322",
        "global_queries": [
            'title.search:(("anti-corruption" OR "anticorruption" OR "corruption" OR "public integrity" OR "public procurement" OR "judicial independence" OR "rule of law" OR "open government") AND (governance OR policy OR state OR democracy OR reform OR accountability OR public))',
            'title_and_abstract.search:(("anti-corruption" OR "public integrity" OR "public procurement" OR "judicial independence" OR "rule of law" OR "whistleblowing" OR "beneficial ownership") AND (governance OR state OR policy OR democracy OR reform OR corruption))',
            'title_and_abstract.search:(("corruption" OR "corrupción") AND ("public procurement" OR "contrataciones" OR "accountability" OR "judicial" OR "Latin America" OR "open contracting" OR "transparency"))',
        ],
        "peru_queries": [
            'title.search:((Peru OR Perú OR Peruvian OR Lima) AND (corruption OR corrupción OR anticorrupción OR integrity OR integridad OR procurement OR contratación OR contrataciones OR "public contracting" OR "control gubernamental" OR Contraloría OR accountability OR judicial OR justicia OR transparencia OR transparency OR bribery OR soborno OR audit OR auditoría OR "gobierno abierto"))',
            'title_and_abstract.search:((Peru OR Perú OR Peruvian) AND (corruption OR corrupción OR "public procurement" OR "contrataciones públicas" OR "contratación pública" OR "control gubernamental" OR "public integrity" OR "integridad pública" OR "judicial reform" OR "reforma judicial" OR "acceso a la justicia" OR "open government" OR "gobierno abierto" OR OSCE OR SEACE OR Contraloría))',
        ],
        "require_re": re.compile(
            r"(anti-?corruption|anticorrupci[oó]n|corruption|corrupci[oó]n|public integrity|"
            r"integridad p[uú]blica|integrity|integridad|public procurement|procurement|"
            r"contrataci[oó]n|contrataciones|compras p[uú]blicas|public contracting|"
            r"control gubernamental|internal control|auditor[ií]a|financial audit|audit\b|"
            r"judicial|justicia|rule of law|estado de derecho|debido proceso|"
            r"accountability|rendici[oó]n de cuentas|transparencia|transparency|"
            r"gobierno abierto|open government|open contracting|bribery|soborno|"
            r"whistleblow|beneficial ownership|fiscalizaci[oó]n|contralor[ií]a)",
            re.I,
        ),
        "exclude_re": re.compile(
            r"(state-owned enterprise reform.*atransparency|chapel hill expert survey|"
            r"ai act|disinformation|financial access in the environmental|"
            r"toward trustworthy artificial intelligence in law|automation bias|"
            r"blockchain|cryptocurrency|deepfake|facial recognition|tax evasion in smes|"
            r"corporate governance board|earnings management|accounting students|"
            r"auditor choice|firm value|stock market|esg disclosure|"
            r"why gen-z is rising|accesibilidad f[ií]sica|discapacidad|"
            r"digitalizaci[oó]n.*proceso penal ecuatoriano|modernizaci[oó]n de la gesti|"
            r"natural resources.*sustainable development.*sn social|"
            r"evaluaci[oó]n de pol[ií]ticas educat)",
            re.I,
        ),
        "boost_re": re.compile(
            r"(anti-?corruption|corruption|corrupci[oó]n|public integrity|procurement|"
            r"contrataciones|control gubernamental|accountability|judicial|rule of law|"
            r"transparency|open government|open contracting|latin america|peru|"
            r"governance|policy|reform|state|institutional|auditor[ií]a|justicia)",
            re.I,
        ),
        "crossref_peru_query": "Peru corruption integrity public procurement justice accountability",
    },
    {
        "slug": "infraestructura",
        "nombre": "Infraestructura Pública, Transporte y Conectividad",
        "global_subfields": "3320|3321|3312|3313|2002|3305",
        "peru_subfields": "3320|3321|3312|2308|2002|2000|3308|3303|3305|3313|3322",
        "global_queries": [
            'title.search:(("public infrastructure" OR "transport infrastructure" OR "infrastructure governance" OR "infrastructure investment" OR "public investment" OR "public-private partnership" OR "port governance" OR "broadband policy" OR "digital infrastructure" OR "rail") AND (policy OR governance OR development OR economic OR growth OR state OR investment OR public OR transition))',
            'title_and_abstract.search:(("infrastructure governance" OR "public-private partnership" OR "port governance" OR "transport policy" OR "broadband policy" OR "infrastructure gap" OR "public investment") AND (policy OR governance OR institutional OR development OR state))',
            'title_and_abstract.search:(("transport infrastructure" OR "port" OR "broadband" OR "digital divide") AND ("economic development" OR "public policy" OR "governance" OR "Latin America"))',
        ],
        "peru_queries": [
            'title.search:((Peru OR Perú OR Peruvian OR Lima OR Callao OR Chancay) AND (infrastructure OR infraestructura OR transport OR transporte OR port OR puerto OR Chancay OR road OR carretera OR carreteras OR broadband OR "banda ancha" OR telecom OR connectivity OR conectividad OR "Internet Para Todos" OR "public investment" OR "inversión pública" OR "obras" OR metro OR railway OR aeropuerto OR airport OR logistics OR logística OR "cierre de brechas"))',
            'title_and_abstract.search:((Peru OR Perú OR Peruvian OR Chancay) AND ("public investment" OR "inversión pública" OR "infrastructure" OR "infraestructura" OR "broadband" OR "banda ancha" OR "connectivity" OR "public transport" OR "transporte público" OR "Chancay" OR "OSITRAN" OR "Invierte.pe" OR "obras paralizadas" OR "obras públicas"))',
        ],
        "require_re": re.compile(
            r"(infrastructure|infraestructura|transport|transporte|port\b|ports\b|puerto|"
            r"chancay|road\b|roads\b|carretera|highway|broadband|banda ancha|telecom|"
            r"connectivity|conectividad|internet para todos|digital divide|brecha digital|"
            r"public investment|inversi[oó]n p[uú]blica|obras?\b|metro\b|railway|rail\b|"
            r"aeropuerto|airport|logistics|log[ií]stica|public-private partnership|app\b|"
            r"concesi[oó]n|concession|cierre de brechas|agglomeration|mobility|movilidad)",
            re.I,
        ),
        "exclude_re": re.compile(
            r"(culture and society|healthcare.*digital divide|digital transformation in governance|"
            r"e-government in increasing transparency|social inclusion in public services|"
            r"urban industrial chain|pitahaya|land use and land cover|short supply chains|"
            r"circular strategies|producci[oó]n agropecuaria|green corridor along the chili river|"
            r"prueba digital en el proceso penal|garant[ií]a del derecho fundamental|"
            r"government digital.*modernizaci[oó]n|landslide risk mapping|"
            r"long-run effects of government spending|electric vehicle charging|"
            r"autonomous vehicle|pavement material|asphalt|concrete mix|beam|bridge deck|"
            r"traffic signal optimization|pedestrian detection)",
            re.I,
        ),
        "boost_re": re.compile(
            r"(infrastructure|infraestructura|transport|transporte|port|puerto|chancay|"
            r"broadband|banda ancha|connectivity|conectividad|public investment|"
            r"inversi[oó]n p[uú]blica|public-private|governance|policy|economic development|"
            r"digital divide|latin america|peru|callao|lima|road|carretera|railway|metro|"
            r"regional science|telecommunications)",
            re.I,
        ),
        "crossref_peru_query": "Peru public infrastructure transport port Chancay broadband connectivity investment",
    },
    {
        "slug": "educacion",
        "nombre": "Educación, Aprendizajes y Gestión Escolar",
        "default_subfield_id": "3304",
        "default_discipline": "Education",
        "global_subfields": "3304|3320|3321|3312|2002",
        "peru_subfields": "3304|3320|3321|3312|2308|2002|2000|3308|3303|3305",
        "global_queries": [
            'title_and_abstract.search:(("education policy" OR "educational reform" OR "teacher reform" OR "school management" OR "school governance" OR "higher education governance" OR "learning outcomes") AND (policy OR governance OR reform OR accountability OR equity OR "Latin America"))',
            'title_and_abstract.search:(("PISA" OR "learning poverty" OR "education financing" OR "teacher quality" OR "teacher accountability" OR "higher education accreditation") AND (policy OR reform OR governance OR public))',
        ],
        "peru_queries": [
            'title.search:((Peru OR Perú OR Peruvian OR Lima OR SUNEDU OR MINEDU) AND (education OR educación OR educativa OR educativo OR school OR escolar OR teacher OR docente OR magisterial OR university OR universitaria OR universidad OR learning OR aprendizajes OR PISA OR SUNEDU OR accreditation OR licenciamiento))',
            'title_and_abstract.search:((Peru OR Perú OR Peruvian) AND ("education policy" OR "política educativa" OR "reforma magisterial" OR "gestión escolar" OR "educación superior" OR SUNEDU OR "learning outcomes" OR "calidad educativa" OR "deserción escolar"))',
        ],
        "crossref_peru_queries": [
            "Peru education",
            "Perú educación",
            "Peru higher education",
            "Perú universidad SUNEDU",
            "Perú docente",
        ],
        "crossref_global_queries": [
            "education policy reform learning outcomes",
            "teacher reform accountability school management",
            "higher education governance accreditation policy",
            "PISA educational inequality public policy",
        ],
        "require_re": re.compile(
            r"(education policy|educational policy|pol[ií]tica[s]? educativa[s]?|"
            r"education reform|educational reform|reforma educativa|reforma magisterial|"
            r"school management|gesti[oó]n escolar|school governance|gobernanza escolar|"
            r"teacher reform|teacher policy|teacher quality|teacher evaluation|docente[s]?|"
            r"magisterial|learning outcomes?|aprendizaje[s]?|learning crisis|learning poverty|"
            r"pisa\b|higher education|educaci[oó]n superior|sunedu|licenciamiento|"
            r"accreditation|acreditaci[oó]n|university governance|universidad|universitaria|"
            r"educational inequality|desigualdad educativa|school choice|education financing|"
            r"financiamiento educativo|school dropout|deserci[oó]n escolar|calidad educativa|"
            r"public education|educaci[oó]n p[uú]blica|basic education|educaci[oó]n b[aá]sica|"
            r"rural education|educaci[oó]n rural|educational quality|quality of education)",
            re.I,
        ),
        "exclude_re": re.compile(
            r"(early childhood|desarrollo infantil|stunting|anemia|cuna m[aá]s|malnutrition|"
            r"r&d|research and development|patent|innovation system|cti\b|concytec|tvet|"
            r"vocational training|reskilling|skills gap|knowledge economy|human capital|"
            r"generative ai|chatgpt|artificial intelligence|mooc|gamification|self-efficacy|"
            r"pre-service|undergraduate perception|medical student|nursing|dental|pharmacy|"
            r"physical education|music education|tourism|marketing|corporate|employee|"
            r"financial literacy|health literacy|environmental education|sex education|"
            r"special education|autism|dyslexia|adhd|bullying|depression|anxiety|burnout|"
            r"bilingual.*neural|bibliometric|scoping review|systematic review of.*ai|"
            r"ai governance|operationalising ai|using ai|chatbots?)",
            re.I,
        ),
        "boost_re": re.compile(
            r"(education policy|pol[ií]tica educativa|reform|reforma|governance|gobernanza|"
            r"school management|gesti[oó]n escolar|teacher|docente|magisterial|learning|"
            r"aprendizaje|pisa|sunedu|higher education|educaci[oó]n superior|accreditation|"
            r"equity|inequality|latin america|peru|minedu|financing|accountability|dropout)",
            re.I,
        ),
        "crossref_peru_query": "Peru education policy school teacher higher education SUNEDU",
    },
    {
        "slug": "capital_humano",
        "nombre": "Capital Humano, Desarrollo Infantil e I+D",
        "default_subfield_id": "1405",
        "default_discipline": "Management of Technology and Innovation",
        "global_subfields": "1405|3303|2002|2000|3320|3321|3317",
        "peru_subfields": "1405|3303|2002|2000|3320|3321|3312|2308|3317|2739",
        "global_queries": [
            'title_and_abstract.search:(("early childhood development" OR "human capital formation" OR "human capital" OR "innovation policy" OR "science technology and innovation" OR "R&D policy" OR "national innovation system") AND (policy OR governance OR productivity OR development OR growth OR public))',
            'title_and_abstract.search:(("skills development" OR "reskilling" OR "talent policy" OR "research and development" OR "STI policy" OR "stunting" OR "child nutrition policy") AND (policy OR investment OR productivity OR development))',
        ],
        "peru_queries": [
            'title.search:((Peru OR Perú OR Peruvian OR Lima OR CONCYTEC) AND ("human capital" OR "capital humano" OR "early childhood" OR "desarrollo infantil" OR stunting OR desnutrición OR anemia OR "Cuna Más" OR innovation OR innovación OR "R&D" OR "I+D" OR "science, technology" OR "ciencia y tecnología" OR CTI OR CONCYTEC OR skills OR habilidades OR productivity OR productividad OR patent))',
            'title_and_abstract.search:((Peru OR Perú OR Peruvian) AND ("early childhood development" OR "desarrollo infantil temprano" OR "human capital" OR "capital humano" OR "innovation policy" OR "política de innovación" OR "national innovation system" OR CONCYTEC OR "Cuna Más" OR "chronic malnutrition" OR "skills formation"))',
        ],
        "crossref_peru_queries": [
            "Peru early childhood",
            "Peru human capital",
            "Peru innovation",
            "Perú innovación",
            "Perú desarrollo infantil",
        ],
        "crossref_global_queries": [
            "innovation policy productivity",
            "national innovation system",
            "R&D policy innovation",
            "early childhood development policy",
        ],
        "require_re": re.compile(
            r"(early childhood|desarrollo infantil|child development|stunting|"
            r"chronic malnutrition|desnutrici[oó]n cr[oó]nica|anemia.*polic|cuna m[aá]s|"
            r"human capital|capital humano|skills? development|skills? formation|"
            r"formaci[oó]n de habilidades|reskilling|upskilling|talent policy|tvet|"
            r"vocational|innovation policy|pol[ií]tica de innovaci[oó]n|national innovation|"
            r"sistema nacional de innovaci[oó]n|science.*technology.*innovation|"
            r"ciencia.*tecnolog[ií]a.*innovaci[oó]n|sti policy|r&d policy|r&d\b|i\+d|"
            r"research and development|concytec|knowledge economy|patent[s]?.*polic|"
            r"technology transfer|technological capability|innovation ecosystem|"
            r"ecosistema de innovaci[oó]n|absorptive capacity|talent attraction)",
            re.I,
        ),
        "exclude_re": re.compile(
            r"(higher education governance|sunedu|school management|gesti[oó]n escolar|"
            r"pisa\b|teacher reform|reforma magisterial|magisterio|k-12|secondary school|"
            r"primary school|school dropout|deserci[oó]n escolar|undergraduate|classroom|"
            r"pedagog|microplastic|soil pollution|toxic metal|gut microbiota|flavonoid|"
            r"pesticide|cancer|carcinoma|clinical trial|hospital|surgery|psychiatric|"
            r"depression|autism|obesity|diabetes|vaccine|breastfeeding.*infection|"
            r"maternal mortality|covid-19.*clinical|generative ai|chatgpt|llm\b|"
            r"neural network|firm esg|stock return|green bond|tourism|hotel|restaurant|"
            r"green human resource|corporate human resource|employee burnout|leadership style|"
            r"dance|scaffolding.*individuality|school readiness.*english|"
            r"bibliometric|literature review of.*ai)",
            re.I,
        ),
        "boost_re": re.compile(
            r"(early childhood|desarrollo infantil|human capital|capital humano|innovation policy|"
            r"science|technology|r&d|cti|concytec|skills|productivity|productividad|"
            r"stunting|cuna m[aá]s|development|policy|governance|latin america|peru|"
            r"public investment|knowledge|patent|national innovation)",
            re.I,
        ),
        "crossref_peru_query": "Peru human capital early childhood innovation policy CONCYTEC",
    },
    {
        "slug": "electoral",
        "nombre": "Sistemas Electorales, Partidos y Comportamiento del Voto",
        "default_subfield_id": "3320",
        "default_discipline": "Political Science and International Relations",
        "global_subfields": "3320|3312|3321|2002",
        "peru_subfields": "3320|3312|3321|2308|2002|2000|3308|3303|3305",
        "global_queries": [
            'title_and_abstract.search:(("electoral system" OR "electoral reform" OR "campaign finance" OR "party financing" OR "political parties" OR "party system" OR "voting behavior" OR "voter turnout") AND (policy OR reform OR comparative OR "Latin America" OR governance OR representation))',
            'title_and_abstract.search:(("compulsory voting" OR "proportional representation" OR "electoral integrity" OR "ballot" OR "primary elections" OR "party fragmentation" OR "bicameral") AND (election OR party OR voter OR reform OR comparative))',
        ],
        "peru_queries": [
            'title.search:((Peru OR Perú OR Peruvian OR Lima OR ONPE OR JNE) AND (electoral OR election OR elecciones OR votación OR voto OR voter OR voting OR party OR parties OR partido OR partidos OR campaign OR campaña OR bicameral OR bicameralidad OR ballot OR primaries OR "gender quota" OR cuota))',
            'title_and_abstract.search:((Peru OR Perú OR Peruvian) AND ("electoral system" OR "sistema electoral" OR "electoral reform" OR "reforma electoral" OR "political parties" OR "partidos políticos" OR "campaign finance" OR "financiamiento político" OR "voting behavior" OR "comportamiento electoral" OR "bicameral" OR ONPE OR JNE))',
        ],
        "crossref_peru_queries": [
            "Peru elections",
            "Peru electoral",
            "Peru voting",
            "Peru political parties",
            "Perú elecciones",
        ],
        "crossref_global_queries": [
            "electoral system reform proportional representation",
            "campaign finance political party funding reform",
            "party system fragmentation polarization voting",
            "compulsory voting voter turnout electoral integrity",
        ],
        "require_re": re.compile(
            r"(electoral|election[s]?|elecci[oó]n|elecciones|political part(y|ies)|"
            r"partido[s]? pol[ií]tico[s]?|party system|sistema de partidos|party collapse|"
            r"party fragmentation|fragmentaci[oó]n partidaria|campaign finance|"
            r"party financ|financiamiento.*pol[ií]tico|financiamiento de campa[ñn]a|"
            r"voting behavior|voter behavior|comportamiento electoral|voter turnout|"
            r"participaci[oó]n electoral|compulsory voting|voto obligatorio|ballot|"
            r"proportional representation|representaci[oó]n proporcional|majoritarian|"
            r"bicameral|bicameralidad|primary election|primarias|electoral integrity|"
            r"integridad electoral|electoral commission|onpe\b|jne\b|gerrymander|"
            r"gender quota.*elect|cuota de g[eé]nero|split-ticket|incumbency|vote choice|"
            r"voto preferencial|preferential voting|electoral volatility|volatilidad electoral)",
            re.I,
        ),
        "exclude_re": re.compile(
            r"(democratic backsliding|autocratization|erosion of democracy|democratic erosion|"
            r"democratic resilience|separation of powers|impeachment|press freedom|"
            r"media freedom|civic space|journalism|voting classifier|ensemble|soft voting|"
            r"majority based voting|breast cancer|churn prediction|sepsis|biodiversity finance|"
            r"machine learning|neural|deep learning|llm\b|chatgpt|blockchain|cryptocurrency|"
            r"smart contract|e-voting security|cybersecurity|health|hospital|clinical|patient|"
            r"stock market|firm value|corporate board|shareholder|consumer|marketing)",
            re.I,
        ),
        "boost_re": re.compile(
            r"(electoral|election|party system|partidos|campaign finance|voting|voter|"
            r"turnout|compulsory|bicameral|representation|reform|reforma|onpe|jne|"
            r"latin america|peru|comparative|volatility|fragmentation|integrity|ballot)",
            re.I,
        ),
        "crossref_peru_query": "Peru electoral system political parties voting campaign finance",
    },
    {
        "slug": "democracia",
        "nombre": "Calidad Democrática, Poderes y Espacio Cívico",
        "default_subfield_id": "3320",
        "default_discipline": "Political Science and International Relations",
        "global_subfields": "3320|3312|3321|3308",
        "peru_subfields": "3320|3312|3321|2308|2002|2000|3308|3303|3305",
        "global_queries": [
            'title_and_abstract.search:(("democratic backsliding" OR "democratic erosion" OR "democratic resilience" OR "autocratization" OR "separation of powers" OR "executive-legislative") AND (democracy OR governance OR institution OR comparative OR "Latin America"))',
            'title_and_abstract.search:(("civic space" OR "press freedom" OR "media freedom" OR "democratic quality" OR "constitutional checks" OR "presidentialism") AND (democracy OR authoritarian OR rule OR institution OR state))',
        ],
        "peru_queries": [
            'title.search:((Peru OR Perú OR Peruvian OR Lima OR Congreso) AND (democracy OR democracia OR democratic OR democrática OR autocratization OR backsliding OR authoritarian OR autoritarismo OR presidential OR presidencialismo OR parliament OR parlamentarismo OR "separation of powers" OR impeachment OR vacancia OR "press freedom" OR "libertad de prensa" OR "civic space" OR "espacio cívico" OR constitutional OR constitucional OR polarization OR polarización))',
            'title_and_abstract.search:((Peru OR Perú OR Peruvian) AND ("democratic backsliding" OR "democratic erosion" OR "quality of democracy" OR "calidad democrática" OR "separation of powers" OR "executive-legislative" OR "impeachment" OR "vacancia presidencial" OR "press freedom" OR "civic space" OR "constitutional crisis"))',
        ],
        "crossref_peru_queries": [
            "Peru democracy",
            "Peru democratic",
            "Peru autocratization",
            "Perú democracia",
            "Perú vacancia",
        ],
        "crossref_global_queries": [
            "democratic backsliding erosion autocratization",
            "democratic resilience separation of powers",
            "civic space press freedom democracy",
            "executive legislative relations presidentialism democracy",
        ],
        "require_re": re.compile(
            r"(democrac(y|ies)|democratic|democr[aá]tic[ao]|democracia|autocratiz|"
            r"backsliding|erosi[oó]n democr|resiliencia democr|democratic erosion|"
            r"democratic resilience|democratic quality|calidad democr|authoritarian|"
            r"autoritarismo|regime|r[eé]gimen|separation of powers|separaci[oó]n de poderes|"
            r"checks and balances|executive-legislative|ejecutivo-legislativo|"
            r"presidentialism|presidencialismo|parliamentarism|parlamentarismo|"
            r"impeachment|vacancia|coup\b|golpe de estado|constitutional crisis|"
            r"crisis constitucional|civic space|espacio c[ií]vico|press freedom|"
            r"libertad de prensa|media freedom|freedom of expression|libertad de expresi[oó]n|"
            r"civil society|sociedad civil|illiberal|populism|populismo|rule of law|"
            r"constitutional court|tribunal constitucional|political crisis|crisis pol[ií]tica)",
            re.I,
        ),
        "exclude_re": re.compile(
            r"(electoral system|electoral reform|campaign finance|party financing|"
            r"voter turnout|compulsory voting|ballot|bicameral|primary election|"
            r"gender quota|biofilm|heat-stress|tomato|supply chain resilience|mpvx|"
            r"tecovirimat|battery|energy storage|ai swarms|malicious ai|microplastic|"
            r"clinical|cancer|patient|hospital|earthquake|flood|mining|water security|"
            r"corporate|marketing|tourism|blockchain|cryptocurrency|llm\b|chatgpt|"
            r"neural network|deep learning|bibliometric|corruption.*procurement|"
            r"impervious corruption|defining corruption|public procurement)",
            re.I,
        ),
        "boost_re": re.compile(
            r"(backsliding|erosion|resilience|autocratization|separation of powers|"
            r"checks and balances|executive-legislative|presidentialism|impeachment|"
            r"vacancia|civic space|press freedom|media freedom|democracy|democracia|"
            r"authoritarian|latin america|peru|constitutional|crisis|populism)",
            re.I,
        ),
        "crossref_peru_query": "Peru democracy backsliding presidentialism impeachment press freedom",
    },
    {
        "slug": "trabajo",
        "nombre": "Mercado Laboral, Informalidad y Protección Social",
        "default_subfield_id": "2002",
        "default_discipline": "Economics and Econometrics",
        "global_subfields": "2002|2000|3320|3321|3312|3303|3308",
        "peru_subfields": "2002|2000|3320|3321|3312|2308|3308|3303|3305",
        "global_queries": [
            'title_and_abstract.search:(("minimum wage" OR "informal employment" OR "labor informality" OR "pension reform" OR "labor inspection" OR "employment policy" OR "unemployment policy") AND (policy OR labor OR labour OR social OR "Latin America" OR economic OR protection))',
            'title_and_abstract.search:(("contributory social protection" OR "collective bargaining" OR "labor market regulation" OR "youth employment" OR "labor market informality") AND (policy OR reform OR wage OR welfare OR formalization))',
        ],
        "peru_queries": [
            'title.search:((Peru OR Perú OR Peruvian OR Lima OR SUNAFIL OR AFP OR ONP) AND (labor OR labour OR laboral OR employment OR empleo OR informalidad OR informality OR "minimum wage" OR "salario mínimo" OR "remuneración mínima" OR pension OR pensión OR pensiones OR AFP OR ONP OR SUNAFIL OR "inspección laboral" OR unemployment OR desempleo OR "social security" OR "seguridad social"))',
            'title_and_abstract.search:((Peru OR Perú OR Peruvian) AND ("labor market" OR "mercado laboral" OR "informal employment" OR "empleo informal" OR "minimum wage" OR "salario mínimo" OR "pension reform" OR "reforma de pensiones" OR "pension system" OR "sistema de pensiones" OR "labor inspection" OR SUNAFIL OR "youth employment"))',
        ],
        "crossref_peru_queries": [
            "Peru labor market informality employment",
            "Peru minimum wage labor policy",
            "Peru pension reform system AFP ONP",
            "Perú informalidad laboral empleo salario mínimo",
            "Perú sistema de pensiones inspección laboral SUNAFIL",
        ],
        "crossref_global_queries": [
            "minimum wage employment informal labor market policy",
            "informal employment formalization policy developing countries",
            "pension reform contributory social protection sustainability",
            "labor inspection enforcement compliance minimum wage",
        ],
        "require_re": re.compile(
            r"(labor market|labour market|mercado laboral|informal employment|empleo informal|"
            r"labor informality|labour informality|informalidad laboral|informalidad\b|"
            r"informal sector|informal work|trabajo informal|minimum wage|salario m[ií]nimo|"
            r"remuneraci[oó]n m[ií]nima|pension[s]?|pensi[oó]n|pensiones|afp\b|onp\b|"
            r"social security|seguridad social|social protection|protecci[oó]n social|"
            r"labor inspection|labour inspection|inspecci[oó]n laboral|sunafil|"
            r"employment polic|pol[ií]tica de empleo|unemployment|desempleo|"
            r"youth employment|empleo juvenil|labor regulation|regulaci[oó]n laboral|"
            r"collective bargaining|negociaci[oó]n colectiva|labor formalization|"
            r"formalizaci[oó]n laboral|wage inequality|gender wage gap|brecha salarial|"
            r"working conditions|condiciones laborales|labor rights|derechos laborales|"
            r"decent work|trabajo decente|precarious work|precariedad laboral)",
            re.I,
        ),
        "exclude_re": re.compile(
            r"(informal mining|artisanal mining|copper mining|criminal governance|"
            r"informal housing|informal settlement|slum|nursing|nurses|clinical|patient|"
            r"hospital|burnout|job satisfaction|turnover intention|work-life|"
            r"organizational commitment|leadership style|green hrm|human resource management|"
            r"miqe|microplastic|quantum|pcr\b|healthcare ai|electronic palm|material|battery|"
            r"generative ai|chatgpt|llm\b|machine learning|neural|deep learning|"
            r"domestic workers: the anita project|health insurance on healthcare utilization|"
            r"tourism|hotel|restaurant|marketing|corporate social responsibility|"
            r"stock market|audit|tax justice|bibliometric|gangs, labor mobility)",
            re.I,
        ),
        "boost_re": re.compile(
            r"(minimum wage|informality|informal employment|labor market|labour market|"
            r"pension|social protection|social security|labor inspection|sunafil|"
            r"employment policy|unemployment|collective bargaining|formalization|"
            r"latin america|peru|wage|reform|afp|onp|labor regulation)",
            re.I,
        ),
        "crossref_peru_query": "Peru labor market informality minimum wage pension reform",
    },
    {
        "slug": "agro_alimentaria",
        "nombre": "Política Agraria, Pesca y Seguridad Alimentaria",
        "default_subfield_id": "3303",
        "default_discipline": "Development",
        "global_subfields": "3303|2002|3320|3321|2308|3305",
        "peru_subfields": "3303|2002|2000|3320|3321|3312|2308|3308|3305",
        "global_queries": [
            'title_and_abstract.search:(("agricultural policy" OR "food security" OR "food insecurity" OR "family farming" OR "smallholder" OR "fisheries governance" OR "agri-food" OR "rural development") AND (policy OR governance OR reform OR "Latin America" OR market OR institutional OR trade))',
            'title_and_abstract.search:(("agrarian reform" OR "land tenure" OR "small-scale fisheries" OR "food sovereignty" OR "value chain" OR "rural poverty") AND (policy OR governance OR development OR institution OR agricultural))',
        ],
        "peru_queries": [
            'title.search:((Peru OR Perú OR Peruvian OR Andes OR Amazon) AND (agriculture OR agricultural OR agraria OR agrario OR farming OR farmer OR campesino OR fisheries OR fishery OR pesca OR pesquera OR artisanal OR "food security" OR "seguridad alimentaria" OR "food insecurity" OR "inseguridad alimentaria" OR "agri-food" OR agroalimentaria OR "value chain" OR "rural development" OR "desarrollo rural" OR irrigation OR riego OR agrarian))',
            'title_and_abstract.search:((Peru OR Perú OR Peruvian) AND ("agricultural policy" OR "política agraria" OR "family farming" OR "agricultura familiar" OR "food security" OR "seguridad alimentaria" OR "food insecurity" OR "inseguridad alimentaria" OR "small-scale fisheries" OR "pesca artesanal" OR "agri-food value chain" OR "rural development"))',
        ],
        "crossref_peru_queries": [
            "Peru food security",
            "Peru food insecurity",
            "Peru agriculture",
            "Peru fisheries",
            "Peru smallholder",
        ],
        "crossref_global_queries": [
            "agricultural policy family farming smallholder governance",
            "food security insecurity public policy governance",
            "small-scale fisheries governance policy",
            "agri-food value chains rural development policy",
        ],
        "require_re": re.compile(
            r"(agricultural polic|pol[ií]tica agraria|agrarian reform|reforma agraria|"
            r"agrarian|agrar[ioa]|family farm|agricultura familiar|smallholder|"
            r"peasant|campesino|fisher(y|ies)|fishing|pesca|pesquer[ao]|artisanal fish|"
            r"agri-?food|agrifood|agroalimentari[ao]|food security|seguridad alimentaria|"
            r"food insecurity|inseguridad alimentaria|food sovereignty|soberan[ií]a alimentaria|"
            r"food system[s]?|sistema[s]? alimentario[s]?|rural development|desarrollo rural|"
            r"rural poverty|pobreza rural|land tenure|tenencia de la tierra|irrigation governance|"
            r"gobernanza del riego|agricultural value chain|cadena[s]? productiva|"
            r"cadena[s]? agroalimentaria|agricultural trade|agricultural subsidy|"
            r"subsidio[s]? agr[ií]cola|hunger policy|right to food|derecho a la alimentaci[oó]n|"
            r"food program|comedor|qali warma|agribusiness.*polic)",
            re.I,
        ),
        "exclude_re": re.compile(
            r"(soil pollution|toxic metal|maillard|plant disease|computer vision|"
            r"deep learning|machine learning|random forest|xgboost|pesticide residue|"
            r"heavy metal|biochar|fertilizer|crop yield prediction|microplastic|iot\b|"
            r"internet of things|blockchain|llm\b|large language model|chatgpt|"
            r"antioxidant|phenolic|essential oil|starch|probiotic|ferment|shelf life|"
            r"sensory|carcass|broiler|dairy cow|aquaculture feed|microalga|genomic|"
            r"gene editing|crispr|fungus|pathogen|nematode|in vitro|extract of|pitahaya|"
            r"maize genetics|potato virus|rice blast|enzyme|protein|metabolite|lipid|"
            r"measuring food system resilience in the peruvian regions of amazonas|"
            r"eat-lancet|clinical|diabetes|obesity|cancer|anemia.*pregnancy|"
            r"nursing|tourism|hotel|restaurant|mining|flood susceptibility|bibliometric)",
            re.I,
        ),
        "boost_re": re.compile(
            r"(food security|food insecurity|agricultural policy|family farming|smallholder|"
            r"fisheries|fishing|pesca|agri-food|rural development|agrarian|land tenure|"
            r"value chain|governance|policy|latin america|peru|andes|subsistence|"
            r"food system|food sovereignty|seguridad alimentaria|agricultura familiar)",
            re.I,
        ),
        "crossref_peru_query": "Peru agricultural policy family farming fisheries food security rural",
    },
]


def _polite_headers() -> dict[str, str]:
    email = os.environ.get("OPENALEX_EMAIL") or os.environ.get("CROSSREF_EMAIL", "")
    ua = f"ApocunaBot/1.0 (+https://github.com/Dase1nn/Apocuna; mailto:{email})" if email else USER_AGENT_BASE
    return {"User-Agent": ua}


def _safe_years_ago(d: date, years: int) -> date:
    try:
        return d.replace(year=d.year - years)
    except ValueError:
        return d.replace(year=d.year - years, day=28)


def _normalize_doi(raw: str | None) -> str:
    if not raw:
        return ""
    doi = raw.strip().lower()
    for prefix in ("https://doi.org/", "http://doi.org/", "https://dx.doi.org/", "http://dx.doi.org/", "doi:"):
        if doi.startswith(prefix):
            doi = doi[len(prefix) :]
    doi = doi.strip().rstrip(".")
    return doi if DOI_RE.match(doi) else ""


def _normalize_title(raw: str | None) -> str:
    if not raw:
        return ""
    return " ".join(NON_ALNUM_RE.sub(" ", raw.lower()).split())


def _clean_text(raw: str | None, max_len: int = MAX_ABSTRACT_LEN) -> str:
    if not raw:
        return ""
    txt = html.unescape(TAG_RE.sub(" ", raw))
    txt = " ".join(txt.split())
    if len(txt) <= max_len:
        return txt
    cut = txt[: max_len - 1].rsplit(" ", 1)[0].rstrip(" ,;:-")
    return (cut or txt[: max_len - 1]) + "…"


def _reconstruct_abstract(inverted_index: dict[str, list[int]] | None) -> str:
    if not inverted_index or not isinstance(inverted_index, dict):
        return ""
    pos_map: dict[int, str] = {}
    for word, positions in inverted_index.items():
        if not isinstance(positions, list):
            continue
        for pos in positions:
            if isinstance(pos, int) and pos >= 0:
                pos_map[pos] = word
    if not pos_map:
        return ""
    max_pos = min(max(pos_map.keys()), 400)
    words = [pos_map[i] for i in range(max_pos + 1) if i in pos_map]
    return _clean_text(" ".join(words), MAX_ABSTRACT_LEN)


def _is_valid_http_url(url: str) -> bool:
    return bool(url and (url.startswith("https://") or url.startswith("http://")) and " " not in url)


def _http_get_with_retry(
    session: requests.Session,
    url: str,
    params: dict[str, Any] | None = None,
    timeout: int = REQUEST_TIMEOUT,
) -> requests.Response | None:
    for attempt in range(MAX_RETRIES):
        try:
            r = session.get(url, params=params, headers=_polite_headers(), timeout=timeout)
            if r.status_code == 200:
                return r
            if r.status_code in (429, 500, 502, 503, 504):
                retry_after = r.headers.get("Retry-After")
                if r.status_code == 429 and retry_after and retry_after.isdigit() and int(retry_after) > 60:
                    # Cuota diaria agotada (ej. presupuesto anónimo de OpenAlex); abortar rápido para activar fallback Crossref
                    return r
                wait = float(retry_after) if retry_after and retry_after.isdigit() else (1.5 * (attempt + 1))
                time.sleep(min(wait, 10.0))
                continue
            return r
        except Exception as exc:
            if attempt == MAX_RETRIES - 1:
                print(f"[WARN] HTTP fallo definitivo {url}: {exc}", file=sys.stderr)
                return None
            time.sleep(1.5 * (attempt + 1))
    return None


def _load_academico_dedup() -> tuple[set[str], set[str]]:
    seen_dois: set[str] = set()
    seen_titles: set[str] = set()
    if not ACADEMICO_FILE.is_file():
        return seen_dois, seen_titles
    try:
        items = json.loads(ACADEMICO_FILE.read_text(encoding="utf-8"))
        if isinstance(items, list):
            for it in items:
                if not isinstance(it, dict):
                    continue
                d = _normalize_doi(it.get("doi"))
                if d:
                    seen_dois.add(d)
                u = (it.get("url") or "").strip()
                if "doi.org/" in u.lower():
                    d2 = _normalize_doi(u.split("doi.org/", 1)[1])
                    if d2:
                        seen_dois.add(d2)
                t = _normalize_title(it.get("titulo"))
                if t:
                    seen_titles.add(t)
    except Exception as exc:
        print(f"[WARN] No se pudo leer academico.json para deduplicar: {exc}", file=sys.stderr)
    return seen_dois, seen_titles


def _fetch_crossref_enrichment(doi: str, session: requests.Session) -> dict[str, str]:
    """Enriquece resumen/revista/url desde Crossref cuando faltan en OpenAlex."""
    if not doi:
        return {}
    r = _http_get_with_retry(session, f"{CROSSREF_WORKS_URL}/{doi}", timeout=15)
    if not r or r.status_code != 200:
        return {}
    try:
        msg = (r.json() or {}).get("message") or {}
        out: dict[str, str] = {}
        raw_abs = msg.get("abstract") or ""
        if raw_abs:
            out["resumen"] = _clean_text(raw_abs, MAX_ABSTRACT_LEN)
        containers = msg.get("container-title") or []
        if containers and isinstance(containers[0], str) and containers[0].strip():
            out["revista"] = containers[0].strip()
        url = msg.get("URL") or ""
        if _is_valid_http_url(url):
            out["url"] = url
        return out
    except Exception:
        return {}


def _extract_subfield_info(work: dict[str, Any]) -> tuple[str, str]:
    topic = work.get("primary_topic") or {}
    sf = topic.get("subfield") or {}
    sf_url = str(sf.get("id") or "")
    sf_id = sf_url.rstrip("/").split("/")[-1] if sf_url else ""
    sf_name = str(sf.get("display_name") or OPENALEX_DISCIPLINAS.get(sf_id, "Social Sciences"))
    return sf_id, sf_name


def _format_authors(work: dict[str, Any]) -> str:
    authorships = work.get("authorships") or []
    names = [
        (a.get("author") or {}).get("display_name", "").strip()
        for a in authorships
        if isinstance(a, dict)
    ]
    names = [n for n in names if n]
    if not names:
        return "Autoría institucional"
    if len(names) > 6:
        return ", ".join(names[:6]) + " et al."
    return ", ".join(names)


def _has_pe_affiliation(work: dict[str, Any]) -> bool:
    for a in work.get("authorships") or []:
        if not isinstance(a, dict):
            continue
        countries = a.get("countries") or []
        if "PE" in countries:
            return True
        for inst in a.get("institutions") or []:
            if isinstance(inst, dict) and inst.get("country_code") == "PE":
                return True
    return False


def _extract_work_record(work: dict[str, Any], allowed_subfields: set[str]) -> dict[str, Any] | None:
    wid = str(work.get("id") or "").strip()
    title = _clean_text(work.get("title") or "", 260)
    if not wid or not title or len(title) < 12:
        return None

    cited = int(work.get("cited_by_count") or 0)
    if cited <= 0:
        return None

    loc = work.get("primary_location") or {}
    source = loc.get("source") or {}
    source_name = str(source.get("display_name") or "").strip()
    source_type = str(source.get("type") or "").strip().lower()
    if source_type and source_type != "journal":
        return None
    if not source_name:
        return None
    if REJECTED_SOURCES_RE.search(source_name):
        return None

    doi = _normalize_doi(work.get("doi"))
    landing_url = str(loc.get("landing_page_url") or "").strip()
    if doi:
        url = f"https://doi.org/{doi}"
    elif _is_valid_http_url(landing_url):
        url = landing_url
    else:
        return None

    pub_date = str(work.get("publication_date") or "").strip()
    pub_year = work.get("publication_year")
    if not pub_date or not re.match(r"^\d{4}-\d{2}-\d{2}$", pub_date):
        return None
    anio = int(pub_year) if isinstance(pub_year, int) else int(pub_date[:4])

    sf_id, sf_name = _extract_subfield_info(work)
    if sf_id not in allowed_subfields:
        return None

    oa = bool((work.get("open_access") or {}).get("is_oa", False))
    resumen = _reconstruct_abstract(work.get("abstract_inverted_index"))

    return {
        "id": wid,
        "doi": doi,
        "titulo": title,
        "autores": _format_authors(work),
        "anio": anio,
        "fecha_publicacion": pub_date,
        "revista": source_name,
        "cited_by_count": cited,
        "fuente_api": "OpenAlex",
        "open_access": oa,
        "url": url,
        "resumen": resumen,
        "tema_disciplina": sf_name,
        "_subfield_id": sf_id,
        "_has_pe_affiliation": _has_pe_affiliation(work),
    }


def _fetch_crossref_fallback(
    cfg: dict[str, Any],
    ambito: str,
    cutoff: str,
    max_date: str,
    session: requests.Session,
) -> list[dict[str, Any]]:
    """Complementa un bloque con Crossref (`query.title`) si OpenAlex aporta menos de 5 papers citados."""
    key = "crossref_peru_queries" if ambito == "peru" else "crossref_global_queries"
    raw_queries = cfg.get(key)
    if isinstance(raw_queries, list) and raw_queries:
        queries = raw_queries
    else:
        fallback_q = cfg["crossref_peru_query"] if ambito == "peru" else cfg.get("crossref_global_query") or cfg["crossref_peru_query"].replace("Peru ", "")
        queries = [fallback_q]

    default_sf = str(cfg.get("default_subfield_id") or "3320")
    default_disc = str(cfg.get("default_discipline") or OPENALEX_DISCIPLINAS.get(default_sf, "Public Policy & Social Sciences"))
    email = (os.environ.get("CROSSREF_EMAIL") or os.environ.get("OPENALEX_EMAIL") or "").strip()

    seen_dois_local: set[str] = set()
    out: list[dict[str, Any]] = []
    for q in queries:
        params: dict[str, Any] = {
            "query.title": q,
            "filter": f"type:journal-article,from-pub-date:{cutoff},until-pub-date:{max_date}",
            "sort": "relevance",
            "order": "desc",
            "rows": 40,
        }
        if email:
            params["mailto"] = email
        r = _http_get_with_retry(session, CROSSREF_WORKS_URL, params=params, timeout=25)
        if not r or r.status_code != 200:
            time.sleep(0.3)
            continue
        try:
            items = ((r.json() or {}).get("message") or {}).get("items") or []
        except Exception:
            continue

        for it in items:
            if not isinstance(it, dict):
                continue
            cited = int(it.get("is-referenced-by-count") or 0)
            if cited <= 0:
                continue
            doi = _normalize_doi(it.get("DOI"))
            if not doi or doi in seen_dois_local:
                continue
            titles = it.get("title") or []
            title = _clean_text(titles[0], 260) if titles else ""
            if not title or len(title) < 12:
                continue
            containers = it.get("container-title") or []
            source_name = html.unescape(" ".join(str(containers[0]).split())) if containers else ""
            if not source_name or REJECTED_SOURCES_RE.search(source_name):
                continue
            url = f"https://doi.org/{doi}"
            date_parts = (
                (it.get("published-online") or it.get("published-print") or it.get("issued") or {})
                .get("date-parts", [[0]])[0]
            )
            if not date_parts or not date_parts[0]:
                continue
            yr = int(date_parts[0])
            mo = int(date_parts[1]) if len(date_parts) > 1 else 1
            dy = int(date_parts[2]) if len(date_parts) > 2 else 1
            pub_date = f"{yr:04d}-{mo:02d}-{dy:02d}"
            if pub_date < cutoff or pub_date > max_date:
                continue
            authors = []
            for a in it.get("author") or []:
                if not isinstance(a, dict):
                    continue
                full = f"{a.get('given', '')} {a.get('family', '')}".strip()
                if full:
                    authors.append(full)
            autores = (", ".join(authors[:6]) + " et al.") if len(authors) > 6 else (", ".join(authors) or "Autoría institucional")
            resumen = _clean_text(it.get("abstract") or "", MAX_ABSTRACT_LEN)
            seen_dois_local.add(doi)
            out.append(
                {
                    "id": f"https://doi.org/{doi}",
                    "doi": doi,
                    "titulo": title,
                    "autores": autores,
                    "anio": yr,
                    "fecha_publicacion": pub_date,
                    "revista": source_name,
                    "cited_by_count": cited,
                    "fuente_api": "Crossref",
                    "open_access": bool(it.get("license")),
                    "url": url,
                    "resumen": resumen,
                    "tema_disciplina": default_disc,
                    "_subfield_id": default_sf,
                    "_has_pe_affiliation": False,
                }
            )
        time.sleep(0.25)
    return out


def _fetch_crossref_peru_fallback(
    cfg: dict[str, Any],
    cutoff: str,
    max_date: str,
    session: requests.Session,
) -> list[dict[str, Any]]:
    return _fetch_crossref_fallback(cfg, "peru", cutoff, max_date, session)


def _is_genuinely_about_peru(record: dict[str, Any]) -> bool:
    """Valida que un paper del bloque Perú trate genuinamente sobre Perú."""
    title = record["titulo"]
    abstract = record.get("resumen") or ""

    has_peru_title = bool(PERU_TITLE_RE.search(title))
    has_other_country_title = bool(OTHER_COUNTRY_TITLE_RE.search(title))

    # Rechaza títulos centrados en otro país aunque mencionen Perú de pasada
    if has_other_country_title and not has_peru_title:
        return False

    if has_peru_title:
        return True

    # Si no está en el título, exige mención institucional/contextual explícita en el resumen
    # (y rechaza estudios globales/multinacionales donde Perú sería solo una fila en una tabla)
    if abstract and PERU_ABS_RE.search(abstract):
        if re.search(r"\b(\d{2,3}\s+countries|global sample|cross-national panel|worldwide)\b", abstract, re.I):
            return False
        return True

    # Autoría/institución peruana (PE) solo si no menciona otro país como foco del título
    if record.get("_has_pe_affiliation") and not has_other_country_title:
        if re.search(r"\b(per[uú]|peruvian|lima|andes|andino|latin america|am[eé]rica latina)\b", abstract, re.I):
            return True

    return False


def _score_candidate(record: dict[str, Any], cfg: dict[str, Any], ambito: str) -> float | None:
    title = record["titulo"]
    if REJECTED_TITLE_LANG_RE.search(title):
        return None
    if REJECTED_SOURCES_RE.search(record["revista"]):
        return None

    text = f"{title} {record['resumen']} {record['revista']}"
    if COMMON_EXCLUDE_RE.search(text) or cfg["exclude_re"].search(text):
        return None
    if not cfg["require_re"].search(title):
        return None

    # Evitar colisiones por formato no-ASCII en títulos en indonesio o spam con espacios rotos
    if re.search(r"\b[a-z]+:[a-z]*atransparency\b", title, re.I):
        return None

    if ambito == "peru":
        if not _is_genuinely_about_peru(record):
            return None
        # Para subfield 2739 (Salud Pública) en Perú exigir eje explícito de política/sistema/financiamiento
        if record.get("_subfield_id") == "2739":
            if not re.search(
                r"(health policy|health system|public health system|health insurance|"
                r"seguro integral|salud p[uú]blica|sistema de salud|health research portfolio|"
                r"financing|financiamiento|cobertura|primary health|atenci[oó]n primaria|"
                r"healthcare utilization|social protection|health reform|minsa|essalud)",
                text,
                re.I,
            ):
                return None
    else:
        # En el bloque global evitamos papers estrictamente monocountry de Perú
        # (ya están reservados para el bloque Perú)
        if PERU_TITLE_RE.search(title) and not re.search(r"\b(latin america|comparative|global|americas|countries)\b", title, re.I):
            return None

    cited = max(1, int(record["cited_by_count"]))
    score = math.log1p(cited) * 18.0 + min(cited, 150) * 0.12

    sf_id = record.get("_subfield_id", "")
    if sf_id in ("3320", "3321"):
        score += 9.0
    elif sf_id in ("2308", "2002", "3313"):
        score += 5.0

    policy_hits = len(set(m.group(0).lower() for m in POLICY_SIGNAL_RE.finditer(text)))
    score += min(policy_hits * 2.5, 10.0)

    boost_hits = len(set(m.group(0).lower() for m in cfg["boost_re"].finditer(text)))
    score += min(boost_hits * 3.0, 12.0)

    if ambito == "peru":
        if PERU_TITLE_RE.search(title):
            score += 20.0
        if record.get("_has_pe_affiliation"):
            score += 5.0
    else:
        if LATAM_SIGNAL_RE.search(text):
            score += 6.0

    if record.get("resumen"):
        score += 3.0
    if record.get("doi"):
        score += 2.0

    return round(score, 3)


def _fetch_candidates_for_bucket(
    cfg: dict[str, Any],
    ambito: str,
    cutoff: str,
    max_date: str,
    session: requests.Session,
) -> list[dict[str, Any]]:
    candidates: dict[str, dict[str, Any]] = {}
    email = os.environ.get("OPENALEX_EMAIL", "").strip()
    api_key = os.environ.get("OPENALEX_API_KEY", "").strip()
    subfields_str = cfg["peru_subfields"] if ambito == "peru" else cfg["global_subfields"]
    allowed_subfields = set(subfields_str.split("|"))
    queries = cfg["peru_queries"] if ambito == "peru" else cfg["global_queries"]

    for query in queries:
        flt = (
            f"type:article,"
            f"primary_location.source.type:journal,"
            f"language:en|es|pt,"
            f"from_publication_date:{cutoff},"
            f"to_publication_date:{max_date},"
            f"primary_topic.subfield.id:{subfields_str},"
            f"cited_by_count:>0,"
            f"{query}"
        )
        params: dict[str, Any] = {
            "filter": flt,
            "sort": "cited_by_count:desc",
            "per-page": 35,
        }
        if email:
            params["mailto"] = email
        if api_key:
            params["api_key"] = api_key

        r = _http_get_with_retry(session, OPENALEX_WORKS_URL, params=params, timeout=REQUEST_TIMEOUT)
        if not r or r.status_code != 200:
            code = r.status_code if r else "ERR"
            body = r.text[:160] if r else ""
            print(f"[WARN] OpenAlex [{cfg['slug']}:{ambito}] HTTP {code}: {body}", file=sys.stderr)
            if r is not None and r.status_code == 429:
                retry_after = r.headers.get("Retry-After")
                if retry_after and retry_after.isdigit() and int(retry_after) > 60:
                    # Cortar bucle para pasar inmediatamente al respaldo Crossref
                    break
            time.sleep(1.0)
            continue

        try:
            results = (r.json() or {}).get("results") or []
        except Exception:
            results = []

        for work in results:
            rec = _extract_work_record(work, allowed_subfields)
            if not rec:
                continue
            if rec["id"] not in candidates:
                candidates[rec["id"]] = rec
        time.sleep(0.85)

    return list(candidates.values())


def _select_top_papers(
    candidates: list[dict[str, Any]],
    cfg: dict[str, Any],
    ambito: str,
    seen_dois: set[str],
    seen_titles: set[str],
    session: requests.Session,
) -> list[dict[str, Any]]:
    scored: list[tuple[float, dict[str, Any]]] = []
    for rec in candidates:
        doi = rec.get("doi") or ""
        tkey = _normalize_title(rec.get("titulo"))
        if (doi and doi in seen_dois) or (tkey and tkey in seen_titles):
            continue
        score = _score_candidate(rec, cfg, ambito)
        if score is None:
            continue
        scored.append((score, rec))

    # Primero filtra por relevancia y elige los más pertinentes; luego ordena estrictamente por citas desc
    scored.sort(key=lambda pair: (pair[0], pair[1]["cited_by_count"]), reverse=True)

    # Tomamos los mejores candidatos relevantes (deduplicando dentro del lote) y ordenamos los 5 finales por citas desc
    pool: list[dict[str, Any]] = []
    local_dois: set[str] = set()
    local_titles: set[str] = set()
    for _score, rec in scored:
        doi = rec.get("doi") or ""
        tkey = _normalize_title(rec.get("titulo"))
        if (doi and (doi in seen_dois or doi in local_dois)) or (tkey and (tkey in seen_titles or tkey in local_titles)):
            continue
        if doi:
            local_dois.add(doi)
        if tkey:
            local_titles.add(tkey)
        pool.append(rec)
        if len(pool) >= 12:
            break

    # Selección final: entre los candidatos altamente pertinentes, orden estricto por cited_by_count:desc
    pool.sort(key=lambda r: (int(r["cited_by_count"]), r["fecha_publicacion"]), reverse=True)

    selected: list[dict[str, Any]] = []
    for rec in pool:
        if len(selected) >= TOP_N_PER_BUCKET:
            break
        doi = rec.get("doi") or ""
        tkey = _normalize_title(rec.get("titulo"))
        if (doi and doi in seen_dois) or (tkey and tkey in seen_titles):
            continue

        # Enriquecer con Crossref si falta resumen o revista
        if doi and (not rec.get("resumen") or not rec.get("revista")):
            cr = _fetch_crossref_enrichment(doi, session)
            if cr.get("resumen") and not rec.get("resumen"):
                rec["resumen"] = cr["resumen"]
                if rec["fuente_api"] == "OpenAlex":
                    rec["fuente_api"] = "OpenAlex + Crossref"
            if cr.get("revista") and not rec.get("revista"):
                rec["revista"] = cr["revista"]
            time.sleep(0.2)

        if not rec.get("resumen"):
            src_label = rec["fuente_api"].split(" + ")[0]
            rec["resumen"] = (
                f"Artículo publicado en {rec['revista']} ({rec['anio']}), "
                f"clasificado en {rec['tema_disciplina']}, con {rec['cited_by_count']} citas registradas en {src_label}."
            )

        if doi:
            seen_dois.add(doi)
        if tkey:
            seen_titles.add(tkey)

        selected.append(
            {
                "id": rec["id"],
                "doi": doi,
                "titulo": rec["titulo"],
                "autores": rec["autores"],
                "anio": rec["anio"],
                "fecha_publicacion": rec["fecha_publicacion"],
                "revista": rec["revista"],
                "cited_by_count": rec["cited_by_count"],
                "fuente_api": rec["fuente_api"],
                "open_access": rec["open_access"],
                "url": rec["url"],
                "resumen": rec["resumen"],
                "tema_disciplina": rec["tema_disciplina"],
                "ambito": ambito,
            }
        )

    return selected


def _load_existing_observatorios() -> dict[str, dict[str, list[dict[str, Any]]]]:
    if not OUT_FILE.is_file():
        return {}
    try:
        data = json.loads(OUT_FILE.read_text(encoding="utf-8"))
        obs = data.get("observatorios") or {}
        if isinstance(obs, dict):
            return obs
    except Exception as exc:
        print(f"[WARN] No se pudo cargar {OUT_FILE}: {exc}", file=sys.stderr)
    return {}


def build_top_papers_payload(
    *,
    preserve_existing: bool = False,
    only_slugs: set[str] | None = None,
    skip_openalex: bool = False,
) -> dict[str, Any]:
    today = datetime.now(timezone.utc).date()
    cutoff = _safe_years_ago(today, 2).isoformat()
    max_date = today.isoformat()

    seen_dois, seen_titles = _load_academico_dedup()
    initial_academico_count = len(seen_dois) + len(seen_titles)

    existing_obs = _load_existing_observatorios() if (preserve_existing or only_slugs) else {}
    preserved_slugs: set[str] = set()
    if preserve_existing:
        for cfg in OBSERVATORIOS_CONFIG:
            s = cfg["slug"]
            if only_slugs and s in only_slugs:
                continue
            bucket = existing_obs.get(s)
            if (
                isinstance(bucket, dict)
                and len(bucket.get("peru") or []) >= TOP_N_PER_BUCKET
                and len(bucket.get("global") or []) >= TOP_N_PER_BUCKET
            ):
                preserved_slugs.add(s)
                for amb in ("peru", "global"):
                    for p in bucket[amb]:
                        d = _normalize_doi(p.get("doi"))
                        t = _normalize_title(p.get("titulo"))
                        if d:
                            seen_dois.add(d)
                        if t:
                            seen_titles.add(t)

    session = requests.Session()
    observatorios_out: dict[str, dict[str, list[dict[str, Any]]]] = {}

    print(
        f"Consultando {'Crossref' if skip_openalex else 'OpenAlex + Crossref'} ({cutoff} .. {max_date}) | "
        f"Claves previas (academico.json + preservados): {len(seen_dois) + len(seen_titles)} "
        f"(academico={initial_academico_count}, preservados={len(preserved_slugs)})"
    )

    for cfg in OBSERVATORIOS_CONFIG:
        slug = cfg["slug"]
        if slug in preserved_slugs:
            observatorios_out[slug] = existing_obs[slug]
            print(f"  [{slug}] PRESERVADO (peru={len(existing_obs[slug]['peru'])}, global={len(existing_obs[slug]['global'])})")
            continue
        if only_slugs and slug not in only_slugs and slug in existing_obs:
            observatorios_out[slug] = existing_obs[slug]
            print(f"  [{slug}] RETENIDO (fuera de --only-slugs)")
            continue

        # Seleccionamos PERÚ primero para que el pool más estrecho preserve sus mejores papers
        # sin que el bloque global los duplique ni desplace.
        peru_candidates = [] if skip_openalex else _fetch_candidates_for_bucket(cfg, "peru", cutoff, max_date, session)
        peru_top = _select_top_papers(peru_candidates, cfg, "peru", seen_dois, seen_titles, session)

        if len(peru_top) < TOP_N_PER_BUCKET:
            cr_extra = _fetch_crossref_peru_fallback(cfg, cutoff, max_date, session)
            if cr_extra:
                merged = peru_candidates + cr_extra
                extra_selected = _select_top_papers(merged, cfg, "peru", seen_dois, seen_titles, session)
                for item in extra_selected:
                    if len(peru_top) >= TOP_N_PER_BUCKET:
                        break
                    peru_top.append(item)
                peru_top.sort(key=lambda r: (int(r["cited_by_count"]), r["fecha_publicacion"]), reverse=True)

        global_candidates = [] if skip_openalex else _fetch_candidates_for_bucket(cfg, "global", cutoff, max_date, session)
        global_top = _select_top_papers(global_candidates, cfg, "global", seen_dois, seen_titles, session)

        if len(global_top) < TOP_N_PER_BUCKET:
            cr_global = _fetch_crossref_fallback(cfg, "global", cutoff, max_date, session)
            if cr_global:
                merged_g = global_candidates + cr_global
                extra_g = _select_top_papers(merged_g, cfg, "global", seen_dois, seen_titles, session)
                for item in extra_g:
                    if len(global_top) >= TOP_N_PER_BUCKET:
                        break
                    global_top.append(item)
                global_top.sort(key=lambda r: (int(r["cited_by_count"]), r["fecha_publicacion"]), reverse=True)

        observatorios_out[slug] = {
            "global": global_top,
            "peru": peru_top,
        }

        print(
            f"  [{slug}] peru={len(peru_top)} (oa={len(peru_candidates)}) | "
            f"global={len(global_top)} (oa={len(global_candidates)})"
        )
        for ambito in ("peru", "global"):
            print(f"    [{ambito.upper()}]")
            for i, p in enumerate(observatorios_out[slug][ambito], 1):
                print(
                    f"      {i}. [{p['cited_by_count']:>3} citas | {p['fecha_publicacion']} | "
                    f"{p['tema_disciplina']}] {p['titulo'][:88]} — {p['revista']}"
                )

    return {
        "generated_at_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "ventana_desde": cutoff,
        "ventana_hasta": max_date,
        "frecuencia": "mensual",
        "fuente": "OpenAlex + Crossref",
        "disciplinas_openalex": OPENALEX_DISCIPLINAS,
        "observatorios": observatorios_out,
    }


def _atomic_write_json(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.replace(tmp, path)


def main() -> int:
    parser = argparse.ArgumentParser(description="Actualiza Top 5 Global + Top 5 Perú por observatorio.")
    parser.add_argument(
        "--preserve-existing",
        action="store_true",
        help="Conserva los observatorios ya completos en observatorios_top_papers.json y consulta solo los faltantes.",
    )
    parser.add_argument(
        "--only-slugs",
        type=str,
        default="",
        help="Lista separada por comas de slugs a regenerar (conserva el resto si existe en observatorios_top_papers.json).",
    )
    parser.add_argument(
        "--skip-openalex",
        action="store_true",
        help="Omite OpenAlex y usa Crossref directamente (útil cuando la cuota anónima diaria de OpenAlex está agotada).",
    )
    args = parser.parse_args()
    only_slugs = {s.strip() for s in args.only_slugs.split(",") if s.strip()} or None

    payload = build_top_papers_payload(
        preserve_existing=args.preserve_existing,
        only_slugs=only_slugs,
        skip_openalex=args.skip_openalex,
    )
    total = sum(
        len(bucket["global"]) + len(bucket["peru"])
        for bucket in payload["observatorios"].values()
    )
    short = [
        f"{slug}:{ambito}({len(bucket[ambito])})"
        for slug, bucket in payload["observatorios"].items()
        for ambito in ("global", "peru")
        if len(bucket[ambito]) < TOP_N_PER_BUCKET
    ]

    if short:
        print(
            f"[ERROR] Bloques incompletos (<{TOP_N_PER_BUCKET} papers): {short}",
            file=sys.stderr,
        )
        _atomic_write_json(OUT_FILE.with_suffix(".debug.json"), payload)
        return 1

    # Validación final de integridad, orden desc por citas y cero duplicados (incl. academico.json)
    acad_dois, acad_titles = _load_academico_dedup()
    seen_dois: set[str] = set(acad_dois)
    seen_titles: set[str] = set(acad_titles)

    required_keys = {
        "id",
        "doi",
        "titulo",
        "autores",
        "anio",
        "fecha_publicacion",
        "revista",
        "cited_by_count",
        "fuente_api",
        "open_access",
        "url",
        "resumen",
        "tema_disciplina",
        "ambito",
    }

    for slug, bucket in payload["observatorios"].items():
        for ambito in ("global", "peru"):
            papers = bucket[ambito]
            prev_cites = 10**9
            for p in papers:
                missing = required_keys - set(p.keys())
                if missing:
                    print(f"[ERROR] Claves faltantes en {slug}:{ambito}: {missing}", file=sys.stderr)
                    return 1
                if p.get("ambito") != ambito:
                    print(f"[ERROR] ambito inválido en {slug}:{ambito}: {p.get('ambito')}", file=sys.stderr)
                    return 1
                if not _is_valid_http_url(p.get("url", "")):
                    print(f"[ERROR] URL inválida en {slug}:{ambito}: {p.get('url')}", file=sys.stderr)
                    return 1
                cites = int(p.get("cited_by_count", 0))
                if cites <= 0:
                    print(f"[ERROR] Paper sin citas en {slug}:{ambito}: {p.get('titulo')}", file=sys.stderr)
                    return 1
                if cites > prev_cites:
                    print(f"[ERROR] Orden no descendente por citas en {slug}:{ambito}", file=sys.stderr)
                    return 1
                prev_cites = cites
                d = _normalize_doi(p.get("doi"))
                t = _normalize_title(p.get("titulo"))
                if (d and d in seen_dois) or (t and t in seen_titles):
                    print(f"[ERROR] Duplicado detectado en {slug}:{ambito}: {p.get('titulo')}", file=sys.stderr)
                    return 1
                if d:
                    seen_dois.add(d)
                if t:
                    seen_titles.add(t)

    _atomic_write_json(OUT_FILE, payload)
    print(f"OK: {total} artículos únicos guardados en {OUT_FILE}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
