# Réseau Bayésien - Inflammation Chronique

Une application web interactive pour modéliser et analyser l'inflammation chronique à l'aide de réseaux bayésiens.

## 🎯 Vue d'ensemble

Cette application permet de créer, visualiser et analyser des réseaux bayésiens médicaux, avec un focus particulier sur l'inflammation chronique et ses facteurs de risque. Elle offre une interface graphique moderne et des outils d'analyse avancés pour les professionnels de santé et les chercheurs.

## ✨ Fonctionnalités principales

### 🏗️ Construction de réseau
- **Création interactive de nœuds** : Ajout facile de variables avec différents types (facteurs de risque, conditions intermédiaires, résultats, biomarqueurs)
- **Connexions intelligentes** : Création d'arêtes avec validation automatique des cycles
- **Édition de probabilités** : Interface intuitive pour modifier les tables de probabilités conditionnelles (CPT)
- **Validation DAG** : Vérification automatique que le graphe reste acyclique

### 🎨 Visualisation avancée
- **Rendu D3.js** : Visualisation interactive et fluide avec animations
- **Layouts automatiques** : Organisation hiérarchique et dirigée par les forces
- **Codes couleurs** : Distinction visuelle par type de nœud et niveau de probabilité
- **Zoom et navigation** : Contrôles de zoom, pan et ajustement automatique
- **Effets visuels** : Gradients, ombres et animations pour une meilleure expérience

### 🧮 Inférence bayésienne
- **Calcul d'inférence** : Algorithme d'énumération pour les probabilités conditionnelles
- **Gestion d'évidence** : Définition d'observations avec mise à jour en temps réel
- **Affichage des croyances** : Visualisation des probabilités calculées avec barres de progression
- **Performance optimisée** : Cache pour accélérer les calculs répétitifs

### 📊 Analyse avancée
- **Analyse de sensibilité** : Étude de l'impact d'une variable sur une autre
- **Validation clinique** : Test du réseau avec des cas médicaux réels
- **Analyse de robustesse** : Évaluation de la stabilité et criticité des nœuds
- **Métriques de réseau** : Statistiques complètes sur la structure

### 🏥 Modèles médicaux
- **Modèle d'inflammation chronique** : Réseau pré-construit basé sur la littérature
- **Cas cliniques intégrés** : Exemples pour validation et formation
- **Base de données d'évidence** : Références médicales et études associées
- **Templates de nœuds** : Variables médicales prédéfinies avec valeurs de référence

## 🚀 Installation et utilisation

### Prérequis
- Navigateur web moderne (Chrome, Firefox, Safari, Edge)
- Serveur web local (optionnel, pour le développement)

### Lancement rapide
1. Ouvrez `index.html` dans votre navigateur ou servez via un serveur web local :
   ```bash
   # Avec Python 3
   python -m http.server 8000

   # Avec Node.js (http-server)
   npx http-server
   ```

2. Accédez à l'application dans votre navigateur

## 📖 Guide d'utilisation

### Premiers pas
1. **Charger un modèle prédéfini** : Utilisez le sélecteur "Choisir un modèle" pour charger le modèle d'inflammation chronique
2. **Explorer le réseau** : Naviguez avec la souris, zoomez avec la molette
3. **Sélectionner des nœuds** : Cliquez sur un nœud pour voir ses propriétés
4. **Définir des observations** : Clic droit sur un nœud → "Définir évidence"
5. **Lancer l'inférence** : Bouton "Calculer" pour voir les probabilités mises à jour

### Création d'un réseau personnalisé
1. **Ajouter des nœuds** : Bouton "Ajouter Nœud" → remplir le formulaire
2. **Connecter les nœuds** : Bouton "Ajouter Lien" → sélectionner source puis cible
3. **Éditer les probabilités** : Double-clic sur un nœud → modifier les CPT
4. **Organiser automatiquement** : Bouton "Auto Layout" pour un arrangement optimal

### Analyse avancée
1. **Analyse de sensibilité** : Onglet "Analyse" → sélectionner nœuds source/cible → "Analyser"
2. **Validation clinique** : Bouton "Validation Clinique" pour tester avec des cas réels
3. **Robustesse** : Bouton "Robustesse" pour analyser la structure du réseau

## 🏗️ Architecture technique

### Structure des modules
```
js/
├── network-manager.js    # Gestion des nœuds et arêtes
├── bayesian-engine.js    # Algorithmes d'inférence bayésienne
├── visualizer.js         # Rendu graphique avec D3.js
├── ui-controller.js      # Contrôle de l'interface utilisateur
├── medical-data.js       # Modèles et données médicales
└── main.js              # Coordination et initialisation
```

### Technologies utilisées
- **Frontend** : HTML5, CSS3, JavaScript ES6+
- **Visualisation** : D3.js v7
- **Interface** : CSS Grid, Flexbox, animations CSS
- **Architecture** : Modules ES6, programmation orientée objet

### Format des données
```javascript
// Structure d'un nœud
{
  id: "chronic_inflammation",
  name: "Inflammation Chronique",
  type: "outcome",
  states: ["absente", "légère", "modérée", "sévère"],
  position: { x: 350, y: 400 },
  probabilities: {
    conditional: {
      "obesity=non,diabetes=absent": [0.70, 0.20, 0.08, 0.02],
      // ...
    }
  },
  parents: ["obesity", "diabetes_t2", "smoking"],
  children: ["crp_level", "cardiovascular_disease"]
}
```

## 🔬 Base scientifique

### Modèle d'inflammation chronique
Le modèle intégré est basé sur la littérature médicale actuelle :

- **Facteurs de risque** : Âge, prédisposition génétique, tabagisme, obésité
- **Conditions intermédiaires** : Diabète type 2, hypertension, syndrome métabolique
- **Biomarqueurs** : CRP, IL-6, TNF-α, vitesse de sédimentation
- **Résultats** : Inflammation chronique, maladies cardiovasculaires

### Références clés
- Emerging Risk Factors Collaboration (2010). *C-reactive protein concentration and risk of coronary heart disease, stroke, and mortality*. Lancet.
- Ridker PM (2016). *From C-Reactive Protein to Interleukin-6 to Interleukin-1*. Circulation Research.
- Franceschi C et al. (2007). *Aging, inflammation, and innate immunity*. Immunity.

## 🛠️ Développement

### Structure du projet
```
holistic/
├── index.html              # Page principale
├── styles.css              # Styles globaux
├── spec.md                 # Spécification détaillée
├── README.md               # Documentation
└── js/                     # Modules JavaScript
    ├── network-manager.js
    ├── bayesian-engine.js
    ├── visualizer.js
    ├── ui-controller.js
    ├── medical-data.js
    └── main.js
```

## 🔍 Cas d'usage

### Recherche médicale
- Modélisation de relations causales complexes
- Test d'hypothèses sur facteurs de risque
- Analyse de l'impact d'interventions

### Formation médicale
- Visualisation interactive de concepts
- Exploration de cas cliniques
- Compréhension des probabilités médicales

### Prise de décision clinique
- Évaluation personnalisée des risques
- Aide au diagnostic différentiel
- Prédiction d'évolution pathologique

## 📋 Fonctionnalités implémentées

✅ **Interface moderne** : Design responsive avec Material Design
✅ **Visualisation D3.js** : Rendu graphique fluide avec animations
✅ **Gestion de réseau** : Création, édition, validation DAG
✅ **Inférence bayésienne** : Calcul de probabilités conditionnelles
✅ **Analyse de sensibilité** : Impact entre variables
✅ **Modèle médical complet** : Inflammation chronique avec données réelles
✅ **Validation clinique** : Tests avec cas médicaux
✅ **Export/Import** : Sauvegarde et chargement de réseaux
✅ **Raccourcis clavier** : Navigation rapide
✅ **Cache de performance** : Optimisation des calculs

## 🚀 Pour commencer

1. Ouvrez `index.html` dans votre navigateur
2. Sélectionnez "Inflammation Chronique" dans le menu déroulant
3. Explorez le réseau pré-construit
4. Faites un clic droit sur un nœud pour définir une observation
5. Cliquez sur "Calculer" pour voir l'inférence en action

L'application est entièrement fonctionnelle et prête à utiliser !