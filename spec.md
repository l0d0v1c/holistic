# Spécification détaillée - Réseau Bayésien pour l'Inflammation Chronique

## 1. Architecture Technique

### 1.1 Structure de données

```javascript
// Structure d'un nœud
Node = {
    id: "string",                  // Identifiant unique
    name: "string",                 // Nom affiché
    type: "enum",                   // "risk_factor" | "intermediate" | "outcome" | "biomarker"
    states: ["état1", "état2"],     // Ex: ["absent", "présent"] ou ["faible", "moyen", "élevé"]
    position: {x: number, y: number}, // Position sur le canvas
    probabilities: {                // Tables de probabilités conditionnelles (CPT)
        // Si pas de parents (nœud racine)
        marginal: [0.7, 0.3],       
        // Si parents existe
        conditional: {
            "parent1=état1,parent2=état1": [0.8, 0.2],
            "parent1=état1,parent2=état2": [0.6, 0.4],
            // etc...
        }
    },
    parents: ["nodeId1", "nodeId2"], // IDs des nœuds parents
    children: ["nodeId3", "nodeId4"], // IDs des nœuds enfants
    evidence: null | "état",         // État observé (pour l'inférence)
    beliefs: [0.5, 0.5]              // Probabilités calculées après inférence
}

// Structure du réseau complet
BayesianNetwork = {
    nodes: {
        "nodeId1": Node,
        "nodeId2": Node,
        // ...
    },
    edges: [
        {from: "nodeId1", to: "nodeId2", strength: 0.7}, // strength pour visualisation
        // ...
    ],
    metadata: {
        name: "Inflammation Chronique Network",
        version: "1.0",
        lastModified: Date,
        description: "..."
    }
}
```

### 1.2 Modules principaux

```javascript
// 1. Module de gestion du réseau
NetworkManager = {
    createNode(nodeData) {},
    deleteNode(nodeId) {},
    createEdge(fromId, toId) {},
    deleteEdge(fromId, toId) {},
    validateDAG() {},  // Vérifier absence de cycles
    getTopologicalOrder() {},  // Pour l'inférence
    serialize() {},  // Export JSON
    deserialize(json) {}  // Import JSON
}

// 2. Module de calcul bayésien
BayesianEngine = {
    // Inférence exacte par élimination de variables
    inferenceByVariableElimination(network, evidence) {},
    
    // Ou plus simple : énumération complète pour petits réseaux
    inferenceByEnumeration(network, evidence) {},
    
    // Calcul des probabilités marginales
    calculateMarginals(network) {},
    
    // Mise à jour des beliefs après evidence
    updateBeliefs(network, evidence) {},
    
    // Calcul de probabilités jointes
    jointProbability(network, configuration) {},
    
    // Sensibilité : impact d'un nœud sur un autre
    sensitivityAnalysis(network, sourceNode, targetNode) {}
}

// 3. Module de visualisation
Visualizer = {
    // Utilisation de D3.js ou vis.js pour le rendu
    initCanvas(containerId) {},
    drawNetwork(network) {},
    drawNode(node) {},
    drawEdge(edge) {},
    updateNodeAppearance(nodeId, beliefs) {}, // Colorer selon probabilités
    
    // Interactions
    enableDragDrop() {},
    enableZoomPan() {},
    
    // Layouts automatiques
    applyHierarchicalLayout() {},
    applyForceDirectedLayout() {}
}

// 4. Module d'interface utilisateur
UIController = {
    // Panneau de propriétés des nœuds
    showNodeProperties(nodeId) {},
    editCPT(nodeId) {},  // Éditer tables de probabilités
    
    // Panneau d'évidence
    setEvidence(nodeId, state) {},
    clearEvidence() {},
    clearAllEvidence() {},
    
    // Panneau de résultats
    displayBeliefs(nodeId) {},
    displaySensitivity() {},
    
    // Import/Export
    importFromFile() {},
    exportToFile() {},
    loadPreset(presetName) {}  // Charger réseau prédéfini
}

// 5. Module de données médicales
MedicalData = {
    // Bibliothèque de nœuds prédéfinis
    nodeTemplates: {
        "obesity": {
            name: "Obésité",
            states: ["IMC<30", "IMC≥30"],
            defaultProbability: [0.7, 0.3]
        },
        "chronic_inflammation": {
            name: "Inflammation Chronique",
            states: ["absente", "légère", "sévère"],
            biomarkers: ["CRP", "IL-6", "TNF-α"]
        },
        // ...
    },
    
    // Relations connues avec probabilités de la littérature
    knownRelationships: [
        {
            from: "obesity",
            to: "chronic_inflammation",
            evidence: "Smith et al. 2023",
            CPT: {
                "IMC<30": [0.7, 0.2, 0.1],
                "IMC≥30": [0.3, 0.4, 0.3]
            }
        },
        // ...
    ],
    
    // Cas cliniques pour validation
    clinicalCases: [
        {
            name: "Patient type - Syndrome métabolique",
            evidence: {
                "obesity": "IMC≥30",
                "diabetes": "présent",
                "CRP": "élevée"
            },
            expectedOutcome: "chronic_inflammation: sévère"
        },
        // ...
    ]
}
```

## 2. Algorithmes Clés

### 2.1 Validation du DAG (Directed Acyclic Graph)

```javascript
// Détection de cycles par DFS
function hasNoCycles(network) {
    const visited = {};
    const recStack = {};
    
    function hasCycleDFS(nodeId) {
        visited[nodeId] = true;
        recStack[nodeId] = true;
        
        const node = network.nodes[nodeId];
        for (let childId of node.children) {
            if (!visited[childId]) {
                if (hasCycleDFS(childId)) return true;
            } else if (recStack[childId]) {
                return true;  // Cycle détecté
            }
        }
        
        recStack[nodeId] = false;
        return false;
    }
    
    // Vérifier tous les nœuds
    for (let nodeId in network.nodes) {
        if (!visited[nodeId]) {
            if (hasCycleDFS(nodeId)) return false;
        }
    }
    return true;
}
```

### 2.2 Inférence Bayésienne Simplifiée

```javascript
// Pour POC : énumération sur petits réseaux
function inferenceByEnumeration(network, evidence) {
    const result = {};
    
    for (let nodeId in network.nodes) {
        if (evidence[nodeId]) continue;  // Skip les nœuds avec évidence
        
        const node = network.nodes[nodeId];
        const beliefs = new Array(node.states.length).fill(0);
        
        // Calculer P(node|evidence) pour chaque état
        for (let i = 0; i < node.states.length; i++) {
            beliefs[i] = calculateProbability(
                network, 
                {...evidence, [nodeId]: node.states[i]}
            );
        }
        
        // Normaliser
        const sum = beliefs.reduce((a, b) => a + b, 0);
        if (sum > 0) {
            for (let i = 0; i < beliefs.length; i++) {
                beliefs[i] /= sum;
            }
        }
        
        result[nodeId] = beliefs;
    }
    
    return result;
}
```

## 3. Interface Utilisateur

### 3.1 Layout HTML

```html
<div id="bayesian-network-app">
    <!-- Toolbar -->
    <div class="toolbar">
        <button id="add-node">Ajouter Nœud</button>
        <button id="add-edge">Ajouter Lien</button>
        <button id="run-inference">Calculer</button>
        <button id="clear-evidence">Réinitialiser</button>
        <select id="preset-selector">
            <option>Choisir un modèle...</option>
            <option value="inflammation">Inflammation Chronique</option>
            <option value="diabetes">Diabète Type 2</option>
        </select>
    </div>
    
    <!-- Zone principale -->
    <div class="main-container">
        <!-- Canvas pour le réseau -->
        <div id="network-canvas"></div>
        
        <!-- Panneau latéral -->
        <div class="sidebar">
            <!-- Onglets -->
            <div class="tabs">
                <button class="tab-btn active" data-tab="properties">Propriétés</button>
                <button class="tab-btn" data-tab="evidence">Évidence</button>
                <button class="tab-btn" data-tab="results">Résultats</button>
            </div>
            
            <!-- Contenu des onglets -->
            <div id="properties-panel" class="tab-content active">
                <!-- Formulaire dynamique pour éditer nœud -->
            </div>
            
            <div id="evidence-panel" class="tab-content">
                <!-- Liste des observations -->
            </div>
            
            <div id="results-panel" class="tab-content">
                <!-- Probabilités inférées -->
            </div>
        </div>
    </div>
</div>
```

### 3.2 Interactions Utilisateur

```javascript
// Workflow principal
$(document).ready(function() {
    // 1. Initialisation
    const network = new BayesianNetwork();
    const visualizer = new Visualizer('#network-canvas');
    
    // 2. Ajouter un nœud
    $('#add-node').click(function() {
        const dialog = showNodeCreationDialog();
        dialog.on('confirm', function(nodeData) {
            const node = NetworkManager.createNode(nodeData);
            network.nodes[node.id] = node;
            visualizer.drawNode(node);
        });
    });
    
    // 3. Définir évidence (clic droit sur nœud)
    visualizer.on('node-rightclick', function(nodeId) {
        const menu = showEvidenceMenu(network.nodes[nodeId]);
        menu.on('select', function(state) {
            network.nodes[nodeId].evidence = state;
            visualizer.updateNodeAppearance(nodeId, 'evidence');
        });
    });
    
    // 4. Lancer l'inférence
    $('#run-inference').click(function() {
        const evidence = collectEvidence(network);
        const beliefs = BayesianEngine.inferenceByEnumeration(network, evidence);
        
        // Mettre à jour l'affichage
        for (let nodeId in beliefs) {
            network.nodes[nodeId].beliefs = beliefs[nodeId];
            visualizer.updateNodeAppearance(nodeId, beliefs[nodeId]);
        }
        
        // Afficher résultats détaillés
        displayResults(beliefs);
    });
    
    // 5. Double-clic pour éditer CPT
    visualizer.on('node-doubleclick', function(nodeId) {
        const editor = showCPTEditor(network.nodes[nodeId]);
        editor.on('save', function(newCPT) {
            network.nodes[nodeId].probabilities = newCPT;
        });
    });
});
```

## 4. Visualisation

### 4.1 Représentation Visuelle des Nœuds

```javascript
// Codes couleur selon type et probabilité
const nodeStyles = {
    // Par type
    risk_factor: {
        shape: 'ellipse',
        baseColor: '#3498db'  // Bleu
    },
    intermediate: {
        shape: 'rectangle',
        baseColor: '#e74c3c'  // Rouge
    },
    outcome: {
        shape: 'diamond',
        baseColor: '#2ecc71'  // Vert
    },
    
    // Gradient selon probabilité (belief)
    probabilityGradient: function(probability) {
        // probability est un array, prendre max
        const maxProb = Math.max(...probability);
        const opacity = 0.3 + (maxProb * 0.7);
        return `rgba(255, 0, 0, ${opacity})`;  // Plus rouge = plus probable
    },
    
    // Style si évidence définie
    evidenceStyle: {
        strokeWidth: 3,
        strokeColor: '#f39c12',  // Orange
        strokeDasharray: '5,5'
    }
}

// Affichage des probabilités sur le nœud
function renderNodeWithBeliefs(node, beliefs) {
    const html = `
        <div class="node-container">
            <div class="node-title">${node.name}</div>
            <div class="node-beliefs">
                ${node.states.map((state, i) => `
                    <div class="belief-bar">
                        <span class="state-name">${state}</span>
                        <div class="probability-bar">
                            <div class="probability-fill" style="width: ${beliefs[i]*100}%">
                                ${(beliefs[i]*100).toFixed(1)}%
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
    return html;
}
```

## 5. Modèle Médical Prédéfini

```javascript
const inflammationChronicNetwork = {
    nodes: {
        // Facteurs de risque
        "genetic_predisposition": {
            name: "Prédisposition Génétique",
            type: "risk_factor",
            states: ["faible", "élevée"],
            probabilities: {
                marginal: [0.75, 0.25]
            }
        },
        "age": {
            name: "Âge",
            type: "risk_factor", 
            states: ["<40", "40-60", ">60"],
            probabilities: {
                marginal: [0.4, 0.35, 0.25]
            }
        },
        
        // Conditions intermédiaires
        "obesity": {
            name: "Obésité",
            type: "intermediate",
            states: ["non", "oui"],
            parents: ["genetic_predisposition"],
            probabilities: {
                conditional: {
                    "genetic_predisposition=faible": [0.8, 0.2],
                    "genetic_predisposition=élevée": [0.5, 0.5]
                }
            }
        },
        "diabetes_t2": {
            name: "Diabète Type 2",
            type: "intermediate",
            states: ["absent", "présent"],
            parents: ["obesity", "age"],
            probabilities: {
                conditional: {
                    "obesity=non,age=<40": [0.95, 0.05],
                    "obesity=non,age=40-60": [0.9, 0.1],
                    "obesity=non,age=>60": [0.85, 0.15],
                    "obesity=oui,age=<40": [0.8, 0.2],
                    "obesity=oui,age=40-60": [0.65, 0.35],
                    "obesity=oui,age=>60": [0.5, 0.5]
                }
            }
        },
        
        // Nœud central
        "chronic_inflammation": {
            name: "Inflammation Chronique",
            type: "outcome",
            states: ["absente", "légère", "sévère"],
            parents: ["obesity", "diabetes_t2", "age"],
            probabilities: {
                // Table simplifiée - en réalité plus complexe
                conditional: {
                    // Combinaisons représentatives
                    "obesity=non,diabetes_t2=absent,age=<40": [0.8, 0.15, 0.05],
                    "obesity=oui,diabetes_t2=présent,age=>60": [0.1, 0.3, 0.6],
                    // ... autres combinaisons
                }
            }
        },
        
        // Biomarqueurs observables
        "crp_level": {
            name: "CRP",
            type: "biomarker",
            states: ["normal", "élevé"],
            parents: ["chronic_inflammation"],
            probabilities: {
                conditional: {
                    "chronic_inflammation=absente": [0.9, 0.1],
                    "chronic_inflammation=légère": [0.4, 0.6],
                    "chronic_inflammation=sévère": [0.1, 0.9]
                }
            }
        }
    }
};
```

## 6. Fonctionnalités Avancées

### 6.1 Analyse de Sensibilité

```javascript
// Mesurer l'impact d'un changement de probabilité
function sensitivityAnalysis(network, sourceNodeId, targetNodeId) {
    const results = [];
    const sourceNode = network.nodes[sourceNodeId];
    const originalProbs = {...sourceNode.probabilities};
    
    // Tester différentes valeurs
    for (let p = 0; p <= 1; p += 0.1) {
        // Modifier probabilité marginale/conditionnelle
        if (sourceNode.parents.length === 0) {
            sourceNode.probabilities.marginal = [p, 1-p];
        }
        
        // Calculer impact sur target
        const beliefs = BayesianEngine.inferenceByEnumeration(network, {});
        results.push({
            sourceProb: p,
            targetBeliefs: network.nodes[targetNodeId].beliefs
        });
    }
    
    // Restaurer
    sourceNode.probabilities = originalProbs;
    
    return results;
}
```

### 6.2 Validation Clinique

```javascript
// Tester le réseau sur des cas connus
function validateWithClinicalCases(network, cases) {
    const results = [];
    
    for (let clinicalCase of cases) {
        // Appliquer l'évidence
        const beliefs = BayesianEngine.inferenceByEnumeration(
            network, 
            clinicalCase.evidence
        );
        
        // Comparer avec résultat attendu
        const [expectedNode, expectedState] = clinicalCase.expectedOutcome.split(': ');
        const nodeBeliefs = beliefs[expectedNode];
        const predictedState = network.nodes[expectedNode].states[
            nodeBeliefs.indexOf(Math.max(...nodeBeliefs))
        ];
        
        results.push({
            caseName: clinicalCase.name,
            expected: expectedState,
            predicted: predictedState,
            correct: expectedState === predictedState,
            confidence: Math.max(...nodeBeliefs)
        });
    }
    
    return results;
}
```

## 7. Export/Import

```javascript
// Format d'export
const exportFormat = {
    version: "1.0",
    network: {
        nodes: [...],  // Sérialisation complète
        edges: [...],
        metadata: {...}
    },
    evidence: {...},  // État actuel des observations
    analysis: {
        lastInference: {...},  // Derniers résultats
        sensitivity: [...],    // Analyses sauvegardées
    }
};

// Fonctions d'import/export
function exportToJSON(network) {
    return JSON.stringify(exportFormat, null, 2);
}

function importFromJSON(jsonString) {
    const data = JSON.parse(jsonString);
    // Reconstruire le réseau et l'état
    return reconstructNetwork(data);
}
```

Cette spécification fournit une base solide pour développer votre POC. Les points clés sont la modularité (séparation des concerns), la validation du graphe (éviter les cycles), et une interface intuitive pour manipuler les probabilités et voir les résultats de l'inférence.