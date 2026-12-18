# Hlídání bot

Web hlídá cenu a sklad tří párů ve velikosti 43: adidas Superstar (pánské, bílé s černými pruhy; adidas vede EU 43 jako 43 1/3), Nike Air Max 90 Leather černé a Nike Air Force 1 '07 celočerné. Čte soubor `public/data/shoes.json`, který vytváří `npm run update-shoes`:

- **Nike.com:** produktová stránka podle kódu barevné varianty (velikosti, jejich GTIN a cena v eurech) a dostupnost GTIN z téhož API, které volá stránka (`api.nike.com/deliver/available_gtins/v3`, skupina `XP` pro evropské obchody). Ceny v eurech se přepočítávají denním kurzem ČNB.
- **Footshop:** stránky kategorií obsahují seznam produktů jako JSON s cenou, slevou a velikostmi, které jdou objednat. Produktové stránky a vyhledávání skripty nepouštějí, proto má každá bota v konfiguraci své kategorie.
- **AD Sport:** vyhledávání podle kódu a produktová stránka, kde je u každé velikosti „skladem“, nebo dodání od dodavatele (stránka to ukazuje jako *Na objednávku*).
- **adidas.cz, Zalando, About You:** roboty blokují (adidas a Zalando i skutečný prohlížeč bez člověka, About You posílá produkty jen plnohodnotnému prohlížeči), takže se automaticky nekontrolují. Stránka u každé boty nabízí odkazy na ruční kontrolu.

Které boty a velikosti se hlídají, určuje [`config.mjs`](./scripts/shoes/config.mjs): kódy barevné varianty (stejné ve všech obchodech; první nalezený vyhrává), označení velikosti a kategorie Footshopu.

Workflow boty kontroluje dvakrát denně, ráno a večer (cron `30 6` a `30 18` UTC), a při ručním spuštění. Obchod, který se nepodaří načíst, si ponechá poslední uložené nabídky (na webu jsou označené) a běh skončí chybou. Do `shoes.json` se ukládá i nejnižší dostupná cena každého dne.

**Boty pod 2 000 Kč:** když jde některá bota ve velikosti koupit levněji než za 2 000 Kč (cena přepočtená na koruny) a při minulé kontrole nešla, založí se zvláštní issue s předmětem „Boty pod 2 000 Kč: …“, takže přijde samostatný e-mail. Každá nabídka se ohlásí jednou, znovu až po návratu nad limit. Limit je `PRICE_LIMIT_CZK` v [`config.mjs`](./scripts/shoes/config.mjs).

**Upozornění:** [`shoe-alert.mjs`](./scripts/shoe-alert.mjs) porovná nové `shoes.json` s předchozím a když se velikost někde objeví skladem nebo zlevní (v měně obchodu, aby se za slevu nepovažoval pohyb kurzu), založí issue přiřazené vlastníkovi repozitáře, stejně jako u letenek.

V patičce jsou odkazy na další stránky ([Eurojackpot přehled](https://shadowhunter96.github.io/eurojackpot-prehled/), slevy v supermarketech, letenky z Prahy), které žijí v repozitáři `eurojackpot-prehled`, a banner restaurace [Hua Long Zhai](https://hualongzhai.cz/).

## Zveřejnění

Workflow [`.github/workflows/pages.yml`](./.github/workflows/pages.yml) web sestaví a zveřejní při každém pushi do větve `main` a po každé kontrole bot, která něco změnila. V repozitáři musí být v **Settings → Pages → Source** zvoleno **GitHub Actions**. Ručně jde kontrola spustit v záložce **Actions** tlačítkem **Run workflow**.

Kdyby obchody stahování z GitHubu blokovaly, dají se data doplnit z vlastního počítače:

```powershell
npm run update-shoes
git add public/data/shoes.json
git commit -m "Aktualizace bot"
git push
```

## Lokální spuštění

Požadavky: Node.js 22+.

```powershell
npm install
npm run dev
```

## Ověření

```powershell
npm test
npm run lint
npm run build
```
