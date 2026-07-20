# Application de Gestion de Dépôt de Boissons - Suivi des Fonctionnalités

Ce document répertorie et détaille les fonctionnalités de l'application de gestion de dépôt au fur et à mesure de leur planification et implémentation.

---

## 🗺️ État d'avancement général

*   **Légende :**
    *   ⏳ **Planifié** : Fonctionnalité définie mais pas encore commencée.
    *   🔄 **En cours** : En cours de développement ou d'intégration.
    *   ✅ **Terminé** : Implémenté, testé et fonctionnel.

---

## 1. ⚙️ Fondations & Configuration
*   [x] **Configuration de la Base de Données (Prisma + SQLite)** `✅ Terminé`
    *   Mise en place de Prisma ORM et configuration du singleton de connexion.
    *   Création du schéma de base de données local SQLite complet (Product, DailySession, Invoice, BarTab, Payment, StockTransfer, Delivery, InventoryAudit).
*   [x] **Design System & Layout Global (Next.js + Tailwind CSS)** `✅ Terminé`
    *   Mise en place d'une interface responsive et tactile à 5 onglets.
    *   Intégration d'un thème moderne avec support du Dark Mode natif.

---

## 2. 📦 Gestion des Stocks
*   [x] **Fiches Produits (Boissons)** `✅ Terminé`
    *   Liste complète des boissons pré-remplie par défaut via le script de seed.
    *   API Produit fonctionnelle.
*   [x] **Double Unité de Stock (Gros & Détail)** `✅ Terminé`
    *   Gestion du stock en casiers (gros) et en bouteilles individuelles (détail).
    *   Prise en charge des quantités décimales pour les casiers incomplets (ex: 0.5 casier).
*   [x] **Mouvements de Stock (Entrées/Sorties)** `✅ Terminé`
    *   Déclassement tactile en 1 clic (Transfert Gros -> Détail) avec conversion automatique casiers/bouteilles.
    *   Formulaire d'enregistrement des factures et livraisons fournisseurs.

---

## 3. 💵 Gestion des Ventes & Clients
*   [x] **Enregistrement des Ventes au Comptoir** `✅ Terminé`
    *   Panier de gros tactile avec sélection rapide et composition de factures.
    *   Gestion des notes de table (bar/détail) avec ajout de consommations et encaissement en direct.
*   [x] **Gestion des Crédits & Dettes** `✅ Terminé`
    *   Suivi précis du statut de paiement des factures de gros (PAYÉ, DETTE ENTIÈRE, AVANCE PARTIELLE).
    *   Module de remboursement des créances clients avec historique des versements par session de caisse.

---

## 4. 💰 Gestion de la Caisse & Clôture
*   [x] **Suivi des Flux de Trésorerie** `✅ Terminé`
    *   Calcul automatique du montant attendu en caisse en agrégeant le fond initial, les recettes de gros et de détail.
*   [x] **Clôture Journalière Automatisée** `✅ Terminé`
    *   Processus de fin de journée pour valider la caisse physique du soir.
    *   Clôture de session avec calcul d'écarts de caisse éventuels.

---

## 📊 5. Comptabilité & Comptes Périodiques
*   [x] **Faire les Comptes (Inventaire)** `✅ Terminé`
    *   Génération de bilans de réconciliation sur mesure à partir de dates données.
    *   Calcul du vendu théorique par rapport aux inventaires physiques de départ et de fin.
    *   Équilibrage des recettes brutes de gros en déduisant la valeur de réapprovisionnement du détail.
