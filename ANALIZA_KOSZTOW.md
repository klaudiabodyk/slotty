# Analiza Kosztów Utrzymania Aplikacji SalonBooker Pro

## Scenariusz użycia
- **50 klientów**
- **~150 zapisów miesięcznie na klienta**
- **Łącznie: ~7,500 zapisów miesięcznie**

## Szacunkowe zużycie zasobów

### Baza danych (MongoDB)
- **Zapisy miesięcznie:** ~7,500 nowych dokumentów
- **Rozmiar dokumentu:** ~200-300 bajtów (appointment)
- **Miesięczny wzrost:** ~2.25 MB
- **Roczny wzrost:** ~27 MB
- **Zapytania:** ~30,000-45,000 zapytań/miesiąc (odczyt kalendarza, tworzenie, edycja)
- **Operacje/sekundę:** ~1-2 ops/sec (średnio), peak ~5-10 ops/sec

### Hosting (Netlify)
- **Frontend:** Statyczne pliki React (~2-5 MB)
- **Netlify Functions:** ~7,500-15,000 wywołań/miesiąc
- **Transfer danych:** ~50-100 GB/miesiąc (50 klientów × wyświetlania kalendarza)
- **Build time:** ~10-20 minut/miesiąc

### Autentykacja (Clerk)
- **Użytkownicy:** ~50 adminów + klienci (nieograniczeni w darmowym planie)
- **MAU (Monthly Active Users):** ~100-200 użytkowników (admini + klienci przeglądający)

---

## Opcja 1: Netlify + MongoDB Atlas (Zalecana)

### MongoDB Atlas

#### Plan M0 (Free Tier) - **0 USD/miesiąc**
- ❌ 512 MB przestrzeni dyskowej - **Niewystarczające** dla 7,500 zapisów/miesiąc
- ❌ ~100 operacji/sekundę - może być na granicy przy peak load
- ❌ Brak automatycznych backupów
- ⚠️ Ograniczona wydajność przy większym obciążeniu

**Ocena:** **Niewystarczające** dla tego obciążenia. Wymagany płatny plan.

#### Plan M10 (Shared) - **~9 USD/miesiąc** ⭐ **ZALECANY**
- ✅ 2 GB RAM, 10 GB przestrzeni dyskowej
- ✅ Automatyczne backupy (tylko snapshot)
- ✅ Lepsza wydajność (~100-200 ops/sec)
- ✅ Wsparcie techniczne
- ✅ Wystarczające dla 7,500 zapisów/miesiąc

**Ocena:** **Wystarczające** dla 50 klientów z 150 wizytami każdy.

#### Plan M20 (Shared) - **~25 USD/miesiąc** (jeśli potrzebne więcej)
- 4 GB RAM, 20 GB przestrzeni dyskowej
- Lepsza wydajność (~200-300 ops/sec)
- Automatyczne backupy
- Wsparcie techniczne

#### Plan Atlas Flex (Serverless) - **~8-15 USD/miesiąc** (alternatywa)
- Elastyczne skalowanie
- 5 GB storage w podstawie
- Płatność za operacje (100-200 ops/sec = ~8-15 USD)
- Maksymalnie 30 USD/miesiąc

### Netlify

#### Plan Free - **0 USD/miesiąc**
- ⚠️ 300 kredytów miesięcznie - **może być niewystarczające**
- ⚠️ 100 GB transferu danych - **na granicy** (50-100 GB/miesiąc)
- ✅ 300 minut build time - wystarczające
- ✅ Netlify Functions (125,000 wywołań/miesiąc) - wystarczające
- ✅ SSL certyfikaty
- ⚠️ Ograniczone funkcje analityczne

**Ocena:** **Możliwe, ale ryzykowne**. Transfer danych może być na granicy limitu.

#### Plan Pro - **19 USD/miesiąc** ⭐ **ZALECANY**
- ✅ 5,000 kredytów miesięcznie - **wystarczające**
- ✅ 1 TB transferu danych - **wystarczające** (50-100 GB/miesiąc)
- ✅ 1,000 minut build time - wystarczające
- ✅ Zaawansowane funkcje analityczne
- ✅ Priority support
- ✅ Branch previews dla każdego klienta

**Ocena:** **Zalecany** dla 50 klientów. Zapewnia bezpieczny margines.

### Clerk (Autentykacja)

#### Plan Free - **0 USD/miesiąc**
- ✅ Do 10,000 MAU (Monthly Active Users)
- ✅ Podstawowe funkcje autentykacji
- ✅ Social logins
- ✅ Wystarczające dla ~100-200 użytkowników (50 adminów + klienci)

**Ocena:** **Wystarczające** dla 50 klientów. Plan Free obejmuje do 10,000 MAU.

#### Plan Pro - **25 USD/miesiąc** (opcjonalnie)
- Nieograniczeni MAU
- Zaawansowane funkcje
- Custom domains
- Priority support
- Advanced user management

**Ocena:** Opcjonalne, jeśli potrzebujesz zaawansowanych funkcji lub przekroczysz 10,000 MAU.

---

## Opcja 2: AWS (Alternatywa)

### AWS Lambda + API Gateway
- **Lambda:** 1,000,000 wywołań/miesiąc w Free Tier (pierwsze 12 miesięcy)
- **Po Free Tier:** ~0.20 USD za 1M wywołań
- **Szacunek:** ~0.50-1 USD/miesiąc (po Free Tier)

### Amazon S3 (Frontend)
- **Free Tier:** 5 GB storage, 20,000 GET requests
- **Po Free Tier:** ~0.50 USD/miesiąc

### MongoDB Atlas (ta sama baza)
- **M0:** 0 USD/miesiąc
- **M10:** ~9 USD/miesiąc

### AWS Route 53 (DNS)
- **Hosted Zone:** 0.50 USD/miesiąc
- **Queries:** ~0.40 USD za milion zapytań

**Szacunkowy koszt AWS:** ~1-2 USD/miesiąc (po Free Tier) + MongoDB

---

## Podsumowanie Kosztów Miesięcznych

### Scenariusz Minimalny (Ryzykowny) - **~9 USD/miesiąc**
- MongoDB Atlas M10: **9 USD** (wymagany - M0 niewystarczające)
- Netlify Free: **0 USD** (ryzyko przekroczenia limitu transferu)
- Clerk Free: **0 USD**
- **RAZEM: 9 USD/miesiąc**
- ⚠️ **Ryzyko:** Możliwe przekroczenie limitu transferu Netlify (100 GB)

### Scenariusz Zalecany (Stabilny) - **~28 USD/miesiąc** ⭐
- MongoDB Atlas M10: **9 USD**
- Netlify Pro: **19 USD** (zalecany dla bezpieczeństwa)
- Clerk Free: **0 USD**
- **RAZEM: 28 USD/miesiąc**
- ✅ **Bezpieczny margines** dla wszystkich zasobów

### Scenariusz Rozwojowy (Większe zasoby) - **~53-78 USD/miesiąc**
- MongoDB Atlas M20: **25 USD** (lub Flex: **15 USD**)
- Netlify Pro: **19 USD**
- Clerk Pro: **25 USD** (opcjonalnie)
- **RAZEM: 53-69 USD/miesiąc**

---

## Rekomendacje

### Dla 50 Klientów (~7,500 zapisów/miesiąc)
✅ **Zalecane:** MongoDB M10 + Netlify Pro + Clerk Free
- **Koszt: ~28 USD/miesiąc**
- Wystarczające dla średniego obciążenia
- Bezpieczny margines dla wszystkich zasobów
- Automatyczne backupy w MongoDB

### Kiedy Rozważyć Wyższe Plany?

#### MongoDB Atlas M20 (~25 USD/miesiąc) - rozważ gdy:
- Przekroczysz 10 GB przestrzeni dyskowej
- Potrzebujesz >200 operacji/sekundę
- Wzrośnie liczba równoczesnych zapytań

#### MongoDB Atlas Flex (~8-15 USD/miesiąc) - alternatywa gdy:
- Chcesz elastyczne skalowanie
- Obciążenie jest zmienne
- Chcesz płacić tylko za użycie

#### Netlify Pro (~19 USD/miesiąc) - **WYMAGANY** gdy:
- Transfer danych >50 GB/miesiąc (Twój przypadek)
- Potrzebujesz zaawansowanych analityk
- Potrzebujesz branch previews dla klientów

#### Clerk Pro (~25 USD/miesiąc) - rozważ gdy:
- Przekroczysz 10,000 MAU
- Potrzebujesz zaawansowanych funkcji
- Potrzebujesz custom domains dla klientów

---

## Prognoza Kosztów na Rok

### Rok 1 (Start - Zalecany plan)
- **Miesięcznie:** 28 USD
- **Rocznie:** 336 USD

### Rok 2-3 (Wzrost - Większe zasoby)
- **Miesięcznie:** 28-53 USD
- **Rocznie:** 336-636 USD

### Rok 4+ (Stabilizacja/Rozwój)
- **Miesięcznie:** 53-78 USD (jeśli wzrośnie do 100+ klientów)
- **Rocznie:** 636-936 USD

---

## Dodatkowe Koszty do Rozważenia

1. **Domena:** ~10-15 USD/rok (np. Namecheap, Cloudflare)
2. **Email (opcjonalnie):** ~5-10 USD/miesiąc (np. SendGrid, Mailgun)
3. **Monitoring (opcjonalnie):** ~0-10 USD/miesiąc (np. Sentry Free, UptimeRobot)
4. **Backup (opcjonalnie):** Wliczone w MongoDB M10+

---

## Wnioski

Dla **50 klientów z ~150 zapisami miesięcznie każdy (łącznie ~7,500 zapisów/miesiąc)**, aplikacja **wymaga płatnych planów** dla stabilnego działania:

- ✅ **MongoDB Atlas M10:** **Wymagany** - M0 niewystarczające dla tego obciążenia
- ✅ **Netlify Pro:** **Zalecany** - Free plan może być na granicy limitu transferu
- ✅ **Clerk Free:** Wystarczające - plan Free obejmuje do 10,000 MAU

**Szacunkowy koszt miesięczny: ~28 USD/miesiąc**

### Szczegółowy Breakdown:
- MongoDB Atlas M10: **9 USD/miesiąc**
- Netlify Pro: **19 USD/miesiąc**
- Clerk Free: **0 USD/miesiąc**
- **RAZEM: 28 USD/miesiąc**

### Koszt roczny:
- **~336 USD/rok** (28 USD × 12 miesięcy)

### Koszt na klienta:
- **~0.56 USD/miesiąc na klienta** (28 USD ÷ 50 klientów)
- **~6.72 USD/rok na klienta**

W miarę wzrostu aplikacji (np. do 100+ klientów), koszty mogą wzrosnąć do **~53-78 USD/miesiąc** w zależności od wybranych planów.

---

## Porównanie Scenariuszy

| Parametr | 5 klientów (100 wizyt) | 50 klientów (150 wizyt) |
|----------|------------------------|-------------------------|
| **Zapisy miesięcznie** | ~500 | ~7,500 |
| **MongoDB** | M0 (Free) - 0 USD | M10 - 9 USD |
| **Netlify** | Free - 0 USD | Pro - 19 USD |
| **Clerk** | Free - 0 USD | Free - 0 USD |
| **Koszt miesięczny** | **0 USD** | **28 USD** |
| **Koszt roczny** | **0 USD** | **336 USD** |
| **Koszt na klienta/miesiąc** | 0 USD | 0.56 USD |

### Wzrost kosztów:
- **15x więcej zapisów** = **28 USD/miesiąc** (zamiast 0 USD)
- **Koszt na klienta:** ~0.56 USD/miesiąc (bardzo niski!)
- **Skalowalność:** Aplikacja może obsłużyć nawet 100+ klientów przy podobnych kosztach

---

*Ostatnia aktualizacja: 2024*
*Ceny mogą się różnić w zależności od regionu i aktualnych ofert dostawców.*
