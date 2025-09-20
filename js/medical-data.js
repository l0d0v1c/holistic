/**
 * Module de données médicales
 * Contient les modèles prédéfinis et les données de référence
 */

class MedicalData {
    constructor() {
        this.nodeTemplates = this._initializeNodeTemplates();
        this.presetNetworks = this._initializePresetNetworks();
        this.clinicalCases = this._initializeClinicalCases();
        this.evidenceDatabase = this._initializeEvidenceDatabase();
    }

    /**
     * Obtient un modèle de nœud prédéfini
     * @param {string} templateId - ID du modèle
     * @returns {Object} Modèle de nœud
     */
    getNodeTemplate(templateId) {
        return this.nodeTemplates[templateId];
    }

    /**
     * Obtient tous les modèles de nœuds
     * @returns {Object} Dictionnaire des modèles
     */
    getAllNodeTemplates() {
        return { ...this.nodeTemplates };
    }

    /**
     * Obtient un réseau prédéfini
     * @param {string} networkId - ID du réseau
     * @returns {Object} Données du réseau
     */
    getPresetNetwork(networkId) {
        return this.presetNetworks[networkId];
    }

    /**
     * Obtient tous les réseaux prédéfinis
     * @returns {Object} Dictionnaire des réseaux
     */
    getAllPresetNetworks() {
        return { ...this.presetNetworks };
    }

    /**
     * Obtient les cas cliniques pour validation
     * @param {string} networkId - ID du réseau
     * @returns {Array} Cas cliniques
     */
    getClinicalCases(networkId) {
        return this.clinicalCases[networkId] || [];
    }

    /**
     * Recherche dans la base de données d'évidence
     * @param {string} query - Terme de recherche
     * @returns {Array} Résultats de recherche
     */
    searchEvidence(query) {
        const results = [];
        const lowercaseQuery = query.toLowerCase();

        for (const evidence of this.evidenceDatabase) {
            if (evidence.title.toLowerCase().includes(lowercaseQuery) ||
                evidence.keywords.some(keyword => keyword.toLowerCase().includes(lowercaseQuery))) {
                results.push(evidence);
            }
        }

        return results;
    }

    /**
     * Valide un réseau avec des cas cliniques
     * @param {Object} network - Réseau à valider
     * @param {Array} cases - Cas cliniques
     * @returns {Object} Rapport de validation
     */
    validateNetworkWithCases(network, cases) {
        const results = {
            totalCases: cases.length,
            correctPredictions: 0,
            incorrectPredictions: 0,
            cases: []
        };

        // Cette méthode nécessiterait l'intégration avec BayesianEngine
        // Implémentation simplifiée pour le POC

        cases.forEach(clinicalCase => {
            const result = {
                caseName: clinicalCase.name,
                evidence: clinicalCase.evidence,
                expected: clinicalCase.expectedOutcome,
                predicted: "Non calculé", // Nécessiterait l'inférence
                correct: false,
                confidence: 0
            };

            results.cases.push(result);
        });

        return results;
    }

    // Méthodes privées d'initialisation

    /**
     * Initialise les modèles de nœuds prédéfinis
     */
    _initializeNodeTemplates() {
        return {
            // Facteurs de risque génétiques
            genetic_predisposition: {
                name: "Prédisposition Génétique",
                type: "risk_factor",
                states: ["faible", "modérée", "élevée"],
                description: "Prédisposition génétique aux maladies inflammatoires",
                defaultProbability: [0.6, 0.3, 0.1],
                category: "genetic"
            },

            family_history: {
                name: "Antécédents Familiaux",
                type: "risk_factor",
                states: ["absents", "présents"],
                description: "Antécédents familiaux de maladies inflammatoires",
                defaultProbability: [0.7, 0.3],
                category: "genetic"
            },

            // Facteurs de risque comportementaux
            smoking: {
                name: "Tabagisme",
                type: "risk_factor",
                states: ["non-fumeur", "ex-fumeur", "fumeur"],
                description: "Statut tabagique du patient",
                defaultProbability: [0.5, 0.3, 0.2],
                category: "lifestyle"
            },

            alcohol_consumption: {
                name: "Consommation d'Alcool",
                type: "risk_factor",
                states: ["faible", "modérée", "excessive"],
                description: "Niveau de consommation d'alcool",
                defaultProbability: [0.4, 0.5, 0.1],
                category: "lifestyle"
            },

            physical_activity: {
                name: "Activité Physique",
                type: "risk_factor",
                states: ["sédentaire", "modérée", "élevée"],
                description: "Niveau d'activité physique",
                defaultProbability: [0.3, 0.5, 0.2],
                category: "lifestyle"
            },

            diet_quality: {
                name: "Qualité du Régime",
                type: "risk_factor",
                states: ["mauvaise", "moyenne", "bonne"],
                description: "Qualité nutritionnelle du régime alimentaire",
                defaultProbability: [0.2, 0.6, 0.2],
                category: "lifestyle"
            },

            // Facteurs démographiques
            age: {
                name: "Âge",
                type: "risk_factor",
                states: ["<40", "40-60", ">60"],
                description: "Groupe d'âge du patient",
                defaultProbability: [0.4, 0.35, 0.25],
                category: "demographic"
            },

            sex: {
                name: "Sexe",
                type: "risk_factor",
                states: ["masculin", "féminin"],
                description: "Sexe biologique",
                defaultProbability: [0.5, 0.5],
                category: "demographic"
            },

            // Conditions intermédiaires
            obesity: {
                name: "Obésité",
                type: "intermediate",
                states: ["non", "oui"],
                description: "Présence d'obésité (IMC ≥ 30)",
                category: "metabolic"
            },

            diabetes_t2: {
                name: "Diabète Type 2",
                type: "intermediate",
                states: ["absent", "présent"],
                description: "Présence de diabète de type 2",
                category: "metabolic"
            },

            metabolic_syndrome: {
                name: "Syndrome Métabolique",
                type: "intermediate",
                states: ["absent", "présent"],
                description: "Présence du syndrome métabolique",
                category: "metabolic"
            },

            hypertension: {
                name: "Hypertension",
                type: "intermediate",
                states: ["normale", "élevée", "hypertension"],
                description: "Niveau de pression artérielle",
                category: "cardiovascular"
            },

            dyslipidemia: {
                name: "Dyslipidémie",
                type: "intermediate",
                states: ["absente", "présente"],
                description: "Trouble du métabolisme lipidique",
                category: "cardiovascular"
            },

            // Résultats principaux
            chronic_inflammation: {
                name: "Inflammation Chronique",
                type: "outcome",
                states: ["absente", "légère", "modérée", "sévère"],
                description: "Niveau d'inflammation chronique systémique",
                category: "inflammatory"
            },

            cardiovascular_disease: {
                name: "Maladie Cardiovasculaire",
                type: "outcome",
                states: ["absente", "présente"],
                description: "Présence de maladie cardiovasculaire",
                category: "cardiovascular"
            },

            autoimmune_disease: {
                name: "Maladie Auto-immune",
                type: "outcome",
                states: ["absente", "présente"],
                description: "Présence de maladie auto-immune",
                category: "autoimmune"
            },

            // Biomarqueurs
            crp_level: {
                name: "CRP",
                type: "biomarker",
                states: ["normal", "élevé", "très-élevé"],
                description: "Niveau de protéine C-réactive",
                referenceValues: {
                    "normal": "< 3 mg/L",
                    "élevé": "3-10 mg/L",
                    "très-élevé": "> 10 mg/L"
                },
                category: "inflammatory"
            },

            il6_level: {
                name: "IL-6",
                type: "biomarker",
                states: ["normal", "élevé"],
                description: "Niveau d'interleukine-6",
                referenceValues: {
                    "normal": "< 7 pg/mL",
                    "élevé": "≥ 7 pg/mL"
                },
                category: "inflammatory"
            },

            tnf_alpha_level: {
                name: "TNF-α",
                type: "biomarker",
                states: ["normal", "élevé"],
                description: "Niveau de facteur de nécrose tumorale alpha",
                referenceValues: {
                    "normal": "< 8.1 pg/mL",
                    "élevé": "≥ 8.1 pg/mL"
                },
                category: "inflammatory"
            },

            esr: {
                name: "VS",
                type: "biomarker",
                states: ["normale", "élevée"],
                description: "Vitesse de sédimentation",
                referenceValues: {
                    "normale": "< 20 mm/h",
                    "élevée": "≥ 20 mm/h"
                },
                category: "inflammatory"
            },

            white_blood_cells: {
                name: "Leucocytes",
                type: "biomarker",
                states: ["normal", "élevé"],
                description: "Nombre de globules blancs",
                referenceValues: {
                    "normal": "4-10 x10³/μL",
                    "élevé": "> 10 x10³/μL"
                },
                category: "hematological"
            }
        };
    }

    /**
     * Initialise les réseaux prédéfinis
     */
    _initializePresetNetworks() {
        return {
            inflammation: {
                name: "Inflammation Chronique",
                description: "Modèle complet de l'inflammation chronique et ses facteurs de risque",
                nodes: {
                    genetic_predisposition: {
                        id: "genetic_predisposition",
                        name: "Prédisposition Génétique",
                        type: "risk_factor",
                        states: ["faible", "modérée", "élevée"],
                        position: { x: 100, y: 100 },
                        probabilities: {
                            marginal: [0.6, 0.3, 0.1]
                        },
                        parents: [],
                        children: ["obesity", "diabetes_t2"]
                    },

                    age: {
                        id: "age",
                        name: "Âge",
                        type: "risk_factor",
                        states: ["<40", "40-60", ">60"],
                        position: { x: 300, y: 100 },
                        probabilities: {
                            marginal: [0.4, 0.35, 0.25]
                        },
                        parents: [],
                        children: ["obesity", "diabetes_t2", "hypertension"]
                    },

                    smoking: {
                        id: "smoking",
                        name: "Tabagisme",
                        type: "risk_factor",
                        states: ["non-fumeur", "ex-fumeur", "fumeur"],
                        position: { x: 500, y: 100 },
                        probabilities: {
                            marginal: [0.5, 0.3, 0.2]
                        },
                        parents: [],
                        children: ["chronic_inflammation", "cardiovascular_disease"]
                    },

                    obesity: {
                        id: "obesity",
                        name: "Obésité",
                        type: "intermediate",
                        states: ["non", "oui"],
                        position: { x: 200, y: 250 },
                        probabilities: {
                            conditional: {
                                "genetic_predisposition=faible,age=<40": [0.85, 0.15],
                                "genetic_predisposition=faible,age=40-60": [0.75, 0.25],
                                "genetic_predisposition=faible,age=>60": [0.70, 0.30],
                                "genetic_predisposition=modérée,age=<40": [0.70, 0.30],
                                "genetic_predisposition=modérée,age=40-60": [0.60, 0.40],
                                "genetic_predisposition=modérée,age=>60": [0.55, 0.45],
                                "genetic_predisposition=élevée,age=<40": [0.55, 0.45],
                                "genetic_predisposition=élevée,age=40-60": [0.45, 0.55],
                                "genetic_predisposition=élevée,age=>60": [0.40, 0.60]
                            }
                        },
                        parents: ["genetic_predisposition", "age"],
                        children: ["diabetes_t2", "chronic_inflammation"]
                    },

                    diabetes_t2: {
                        id: "diabetes_t2",
                        name: "Diabète Type 2",
                        type: "intermediate",
                        states: ["absent", "présent"],
                        position: { x: 400, y: 250 },
                        probabilities: {
                            conditional: {
                                "genetic_predisposition=faible,age=<40,obesity=non": [0.95, 0.05],
                                "genetic_predisposition=faible,age=<40,obesity=oui": [0.80, 0.20],
                                "genetic_predisposition=faible,age=40-60,obesity=non": [0.90, 0.10],
                                "genetic_predisposition=faible,age=40-60,obesity=oui": [0.70, 0.30],
                                "genetic_predisposition=faible,age=>60,obesity=non": [0.85, 0.15],
                                "genetic_predisposition=faible,age=>60,obesity=oui": [0.60, 0.40],
                                "genetic_predisposition=modérée,age=<40,obesity=non": [0.90, 0.10],
                                "genetic_predisposition=modérée,age=<40,obesity=oui": [0.70, 0.30],
                                "genetic_predisposition=modérée,age=40-60,obesity=non": [0.80, 0.20],
                                "genetic_predisposition=modérée,age=40-60,obesity=oui": [0.55, 0.45],
                                "genetic_predisposition=modérée,age=>60,obesity=non": [0.75, 0.25],
                                "genetic_predisposition=modérée,age=>60,obesity=oui": [0.45, 0.55],
                                "genetic_predisposition=élevée,age=<40,obesity=non": [0.80, 0.20],
                                "genetic_predisposition=élevée,age=<40,obesity=oui": [0.55, 0.45],
                                "genetic_predisposition=élevée,age=40-60,obesity=non": [0.65, 0.35],
                                "genetic_predisposition=élevée,age=40-60,obesity=oui": [0.40, 0.60],
                                "genetic_predisposition=élevée,age=>60,obesity=non": [0.55, 0.45],
                                "genetic_predisposition=élevée,age=>60,obesity=oui": [0.30, 0.70]
                            }
                        },
                        parents: ["genetic_predisposition", "age", "obesity"],
                        children: ["chronic_inflammation"]
                    },

                    hypertension: {
                        id: "hypertension",
                        name: "Hypertension",
                        type: "intermediate",
                        states: ["normale", "élevée"],
                        position: { x: 600, y: 250 },
                        probabilities: {
                            conditional: {
                                "age=<40": [0.85, 0.15],
                                "age=40-60": [0.65, 0.35],
                                "age=>60": [0.45, 0.55]
                            }
                        },
                        parents: ["age"],
                        children: ["cardiovascular_disease"]
                    },

                    chronic_inflammation: {
                        id: "chronic_inflammation",
                        name: "Inflammation Chronique",
                        type: "outcome",
                        states: ["absente", "légère", "modérée", "sévère"],
                        position: { x: 350, y: 400 },
                        probabilities: {
                            conditional: {
                                "obesity=non,diabetes_t2=absent,smoking=non-fumeur": [0.70, 0.20, 0.08, 0.02],
                                "obesity=non,diabetes_t2=absent,smoking=ex-fumeur": [0.60, 0.25, 0.12, 0.03],
                                "obesity=non,diabetes_t2=absent,smoking=fumeur": [0.45, 0.30, 0.20, 0.05],
                                "obesity=non,diabetes_t2=présent,smoking=non-fumeur": [0.50, 0.30, 0.15, 0.05],
                                "obesity=non,diabetes_t2=présent,smoking=ex-fumeur": [0.40, 0.35, 0.20, 0.05],
                                "obesity=non,diabetes_t2=présent,smoking=fumeur": [0.25, 0.35, 0.30, 0.10],
                                "obesity=oui,diabetes_t2=absent,smoking=non-fumeur": [0.40, 0.35, 0.20, 0.05],
                                "obesity=oui,diabetes_t2=absent,smoking=ex-fumeur": [0.30, 0.40, 0.25, 0.05],
                                "obesity=oui,diabetes_t2=absent,smoking=fumeur": [0.20, 0.35, 0.35, 0.10],
                                "obesity=oui,diabetes_t2=présent,smoking=non-fumeur": [0.25, 0.35, 0.30, 0.10],
                                "obesity=oui,diabetes_t2=présent,smoking=ex-fumeur": [0.15, 0.30, 0.40, 0.15],
                                "obesity=oui,diabetes_t2=présent,smoking=fumeur": [0.10, 0.25, 0.40, 0.25]
                            }
                        },
                        parents: ["obesity", "diabetes_t2", "smoking"],
                        children: ["crp_level", "il6_level", "cardiovascular_disease"]
                    },

                    cardiovascular_disease: {
                        id: "cardiovascular_disease",
                        name: "Maladie Cardiovasculaire",
                        type: "outcome",
                        states: ["absente", "présente"],
                        position: { x: 550, y: 400 },
                        probabilities: {
                            conditional: {
                                "chronic_inflammation=absente,hypertension=normale,smoking=non-fumeur": [0.90, 0.10],
                                "chronic_inflammation=absente,hypertension=normale,smoking=ex-fumeur": [0.85, 0.15],
                                "chronic_inflammation=absente,hypertension=normale,smoking=fumeur": [0.75, 0.25],
                                "chronic_inflammation=absente,hypertension=élevée,smoking=non-fumeur": [0.75, 0.25],
                                "chronic_inflammation=absente,hypertension=élevée,smoking=ex-fumeur": [0.70, 0.30],
                                "chronic_inflammation=absente,hypertension=élevée,smoking=fumeur": [0.60, 0.40],
                                "chronic_inflammation=légère,hypertension=normale,smoking=non-fumeur": [0.80, 0.20],
                                "chronic_inflammation=légère,hypertension=normale,smoking=ex-fumeur": [0.75, 0.25],
                                "chronic_inflammation=légère,hypertension=normale,smoking=fumeur": [0.65, 0.35],
                                "chronic_inflammation=légère,hypertension=élevée,smoking=non-fumeur": [0.65, 0.35],
                                "chronic_inflammation=légère,hypertension=élevée,smoking=ex-fumeur": [0.60, 0.40],
                                "chronic_inflammation=légère,hypertension=élevée,smoking=fumeur": [0.50, 0.50],
                                "chronic_inflammation=modérée,hypertension=normale,smoking=non-fumeur": [0.65, 0.35],
                                "chronic_inflammation=modérée,hypertension=normale,smoking=ex-fumeur": [0.60, 0.40],
                                "chronic_inflammation=modérée,hypertension=normale,smoking=fumeur": [0.50, 0.50],
                                "chronic_inflammation=modérée,hypertension=élevée,smoking=non-fumeur": [0.50, 0.50],
                                "chronic_inflammation=modérée,hypertension=élevée,smoking=ex-fumeur": [0.45, 0.55],
                                "chronic_inflammation=modérée,hypertension=élevée,smoking=fumeur": [0.35, 0.65],
                                "chronic_inflammation=sévère,hypertension=normale,smoking=non-fumeur": [0.45, 0.55],
                                "chronic_inflammation=sévère,hypertension=normale,smoking=ex-fumeur": [0.40, 0.60],
                                "chronic_inflammation=sévère,hypertension=normale,smoking=fumeur": [0.30, 0.70],
                                "chronic_inflammation=sévère,hypertension=élevée,smoking=non-fumeur": [0.30, 0.70],
                                "chronic_inflammation=sévère,hypertension=élevée,smoking=ex-fumeur": [0.25, 0.75],
                                "chronic_inflammation=sévère,hypertension=élevée,smoking=fumeur": [0.15, 0.85]
                            }
                        },
                        parents: ["chronic_inflammation", "hypertension", "smoking"],
                        children: []
                    },

                    crp_level: {
                        id: "crp_level",
                        name: "CRP",
                        type: "biomarker",
                        states: ["normal", "élevé", "très-élevé"],
                        position: { x: 200, y: 550 },
                        probabilities: {
                            conditional: {
                                "chronic_inflammation=absente": [0.85, 0.12, 0.03],
                                "chronic_inflammation=légère": [0.40, 0.45, 0.15],
                                "chronic_inflammation=modérée": [0.15, 0.50, 0.35],
                                "chronic_inflammation=sévère": [0.05, 0.30, 0.65]
                            }
                        },
                        parents: ["chronic_inflammation"],
                        children: []
                    },

                    il6_level: {
                        id: "il6_level",
                        name: "IL-6",
                        type: "biomarker",
                        states: ["normal", "élevé"],
                        position: { x: 350, y: 550 },
                        probabilities: {
                            conditional: {
                                "chronic_inflammation=absente": [0.80, 0.20],
                                "chronic_inflammation=légère": [0.50, 0.50],
                                "chronic_inflammation=modérée": [0.25, 0.75],
                                "chronic_inflammation=sévère": [0.10, 0.90]
                            }
                        },
                        parents: ["chronic_inflammation"],
                        children: []
                    }
                },

                edges: [
                    { id: "edge_genetic_predisposition_obesity", from: "genetic_predisposition", to: "obesity" },
                    { id: "edge_genetic_predisposition_diabetes_t2", from: "genetic_predisposition", to: "diabetes_t2" },
                    { id: "edge_age_obesity", from: "age", to: "obesity" },
                    { id: "edge_age_diabetes_t2", from: "age", to: "diabetes_t2" },
                    { id: "edge_age_hypertension", from: "age", to: "hypertension" },
                    { id: "edge_obesity_diabetes_t2", from: "obesity", to: "diabetes_t2" },
                    { id: "edge_obesity_chronic_inflammation", from: "obesity", to: "chronic_inflammation" },
                    { id: "edge_diabetes_t2_chronic_inflammation", from: "diabetes_t2", to: "chronic_inflammation" },
                    { id: "edge_smoking_chronic_inflammation", from: "smoking", to: "chronic_inflammation" },
                    { id: "edge_smoking_cardiovascular_disease", from: "smoking", to: "cardiovascular_disease" },
                    { id: "edge_chronic_inflammation_crp_level", from: "chronic_inflammation", to: "crp_level" },
                    { id: "edge_chronic_inflammation_il6_level", from: "chronic_inflammation", to: "il6_level" },
                    { id: "edge_chronic_inflammation_cardiovascular_disease", from: "chronic_inflammation", to: "cardiovascular_disease" },
                    { id: "edge_hypertension_cardiovascular_disease", from: "hypertension", to: "cardiovascular_disease" }
                ],

                metadata: {
                    version: "1.0",
                    description: "Modèle d'inflammation chronique basé sur la littérature médicale",
                    references: [
                        "Emerging Risk Factors Collaboration. (2010). C-reactive protein concentration and risk of coronary heart disease, stroke, and mortality. Lancet.",
                        "Ridker PM. (2016). From C-Reactive Protein to Interleukin-6 to Interleukin-1: Moving Upstream To Identify Novel Targets for Atheroprotection. Circ Res."
                    ]
                }
            },

            diabetes: {
                name: "Diabète Type 2",
                description: "Modèle simplifié du diabète de type 2",
                // Structure similaire mais focalisée sur le diabète
                nodes: {},
                edges: [],
                metadata: {}
            },

            cardiovascular: {
                name: "Risque Cardiovasculaire",
                description: "Modèle de risque cardiovasculaire",
                // Structure similaire mais focalisée sur le risque cardiovasculaire
                nodes: {},
                edges: [],
                metadata: {}
            }
        };
    }

    /**
     * Initialise les cas cliniques pour validation
     */
    _initializeClinicalCases() {
        return {
            inflammation: [
                {
                    name: "Patient type - Syndrome métabolique",
                    description: "Homme de 55 ans, obèse, diabétique, fumeur",
                    evidence: {
                        age: ">60",
                        obesity: "oui",
                        diabetes_t2: "présent",
                        smoking: "fumeur"
                    },
                    expectedOutcome: {
                        chronic_inflammation: "sévère",
                        crp_level: "très-élevé",
                        cardiovascular_disease: "présente"
                    },
                    confidence: 0.85
                },
                {
                    name: "Patient jeune en bonne santé",
                    description: "Femme de 25 ans, poids normal, non-fumeuse",
                    evidence: {
                        age: "<40",
                        obesity: "non",
                        diabetes_t2: "absent",
                        smoking: "non-fumeur"
                    },
                    expectedOutcome: {
                        chronic_inflammation: "absente",
                        crp_level: "normal",
                        cardiovascular_disease: "absente"
                    },
                    confidence: 0.90
                },
                {
                    name: "Patient avec prédisposition génétique",
                    description: "Homme de 45 ans avec forte prédisposition génétique",
                    evidence: {
                        genetic_predisposition: "élevée",
                        age: "40-60",
                        smoking: "ex-fumeur"
                    },
                    expectedOutcome: {
                        chronic_inflammation: "modérée",
                        obesity: "oui"
                    },
                    confidence: 0.75
                },
                {
                    name: "Patient hypertendu",
                    description: "Femme de 65 ans avec hypertension",
                    evidence: {
                        age: ">60",
                        hypertension: "élevée",
                        obesity: "non"
                    },
                    expectedOutcome: {
                        cardiovascular_disease: "présente"
                    },
                    confidence: 0.70
                }
            ]
        };
    }

    /**
     * Initialise la base de données d'évidence médicale
     */
    _initializeEvidenceDatabase() {
        return [
            {
                id: "crp_cvd_2010",
                title: "C-reactive protein concentration and risk of coronary heart disease, stroke, and mortality",
                authors: ["Emerging Risk Factors Collaboration"],
                journal: "Lancet",
                year: 2010,
                pmid: "20031538",
                keywords: ["CRP", "cardiovascular disease", "inflammation", "mortality"],
                findings: "CRP is associated with risk of coronary heart disease, ischemic stroke, and vascular mortality",
                relevantNodes: ["crp_level", "cardiovascular_disease", "chronic_inflammation"],
                strengthOfEvidence: "high",
                summary: "Large meta-analysis demonstrating association between CRP levels and cardiovascular outcomes"
            },
            {
                id: "obesity_inflammation_2006",
                title: "Obesity and systemic inflammation: insights into the etiology of insulin resistance",
                authors: ["Weisberg SP", "McCann D", "Desai M"],
                journal: "Am J Physiol Endocrinol Metab",
                year: 2006,
                pmid: "16822958",
                keywords: ["obesity", "inflammation", "insulin resistance", "adipose tissue"],
                findings: "Obesity is associated with chronic low-grade inflammation contributing to insulin resistance",
                relevantNodes: ["obesity", "chronic_inflammation", "diabetes_t2"],
                strengthOfEvidence: "moderate",
                summary: "Mechanistic study linking obesity to chronic inflammation and metabolic dysfunction"
            },
            {
                id: "smoking_inflammation_2003",
                title: "Cigarette smoking and inflammation: cellular and molecular mechanisms",
                authors: ["Arnson Y", "Shoenfeld Y", "Amital H"],
                journal: "J Rheumatol",
                year: 2010,
                pmid: "20595280",
                keywords: ["smoking", "inflammation", "cytokines", "oxidative stress"],
                findings: "Smoking induces systemic inflammation through multiple pathways",
                relevantNodes: ["smoking", "chronic_inflammation", "il6_level"],
                strengthOfEvidence: "high",
                summary: "Comprehensive review of inflammatory effects of cigarette smoking"
            },
            {
                id: "age_inflammation_2007",
                title: "Aging, inflammation, and innate immunity",
                authors: ["Franceschi C", "Capri M", "Monti D"],
                journal: "Immunity",
                year: 2007,
                pmid: "17950674",
                keywords: ["aging", "inflammaging", "immune system", "chronic inflammation"],
                findings: "Aging is associated with chronic low-grade inflammation (inflammaging)",
                relevantNodes: ["age", "chronic_inflammation"],
                strengthOfEvidence: "high",
                summary: "Landmark paper describing the concept of inflammaging"
            }
        ];
    }
}

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MedicalData;
} else {
    window.MedicalData = MedicalData;
}