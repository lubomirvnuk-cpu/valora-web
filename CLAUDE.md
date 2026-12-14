# valoraplanning.sk – ako aktualizovať web

Web beží na GitHub Pages z vetvy `main` (doména v `CNAME`, DNS vo Websupporte: A 185.199.108.153, AAAA 2606:50c0:8000::153 pre @ aj www).

Zdroj pravdy je `build_valora.py` v Lubovom iCloude: `Valora Planning/valora-web-novy/`. Tu je len hotový výstup.

Postup pri zmene:
1. Na Lubovom Macu (device_bash) uprav `build_valora.py`, pri zmene CSS/JS zvýš `ASSET_VER`, spusti `python3 build_valora.py --force`.
2. Zabaľ výstup bez neverejných súborov:
   `zip -qr ~/gh.zip . -x "build_valora*.py" "*zaloha*" "*.DS_Store" "social assets/*" "__pycache__/*" "*.php" "data/*" ".htaccess" "assets/dl/*.docx" "assets/dl/*zdroj*"`
   a skopíruj ho do `Valora Planning/valora-web-nasadenie-<dátum>.zip`.
3. `device_stage_files` toho zipu, v tomto repe zmaž všetko okrem `.git`, `README.md`, `CLAUDE.md`, rozbaľ zip, commit, push na `main`. GitHub web zverejní do pár minút.

Formuláre (kontakt, kalkulačka, checklist, nabíjacie stanice) posielajú na Google Apps Script „Valora – formuláre z webu“ v účte lubomir.vnuk@gmail.com (`FORM_URL` v build_valora.py a `VV_FORM_URL` v assets/script.js, musia sa zhodovať). Skript pošle e-mail na info@valoraplanning.sk (aj s prílohami) a zapíše dopyt do tabuľky „Valora – dopyty z webu“. Telo požiadavky je JSON ako text/plain (bez CORS preflightu), odpoveď `{"ok":true}`. Od 7. 12. 2026 namiesto FormSubmit, ten bol nespoľahlivý. PHP sa tu nepoužíva.

Kontakt (/kontakt/) je od 14. 12. 2026 dotazník namiesto formulára: `assets/vq.js` + `assets/vq.css` (zdroj aj v iCloude `valora-web-novy/assets/`). Adresu skriptu berie z `data-url` na `#vq`, ktorú dopĺňa build z `FORM_URL`, takže sa mení len na jednom mieste. Posiela rovnaké polia ako starý formulár; odpovede z dotazníka sú na začiatku poľa `sprava`. Odkazy `/kontakt/?sluzba=<kľúč>` predvyberú tému alebo stavebníka.

Pozn.: časť súborov v iCloude je len v cloude a zápis do nich zlyhá (Resource deadlock avoided). Build vtedy spusti v dočasnom priečinku mimo iCloudu (skopíruj tam len build_valora.py), výstup porovnaj s týmto repom a prenes len zmenené súbory.
Staré adresy sa presmerúvajú malými stránkami podľa `REDIRECTS` v build skripte.
