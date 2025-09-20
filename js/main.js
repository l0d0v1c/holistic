/**
 * Script principal de l'application
 * Initialise et coordonne tous les modules
 */

// Variables globales pour l'application
let networkManager;
let bayesianEngine;
let visualizer;
let uiController;
let medicalData;

/**
 * Initialise l'application
 */
function initializeApplication() {
    try {
        // Initialiser les modules principaux
        networkManager = new NetworkManager();
        bayesianEngine = new BayesianEngine();
        visualizer = new Visualizer('#network-canvas');
        medicalData = new MedicalData();

        // Initialiser le contrôleur UI (doit être fait après les autres modules)
        uiController = new UIController(networkManager, bayesianEngine, visualizer);

        // Rendre uiController disponible globalement pour les événements HTML
        window.uiController = uiController;

        // Configurer les événements de redimensionnement
        setupResizeHandlers();

        // Charger le modèle par défaut
        loadDefaultModel();

        // Mettre à jour les statistiques initiales
        uiController.updateStats();

        // Configurer la prise en charge des modèles prédéfinis
        setupPresetSupport();

        // Ajouter des fonctionnalités d'analyse de sensibilité avancées
        setupAdvancedAnalysis();

        console.log('Application initialisée avec succès');

        // Afficher un message de bienvenue
        setTimeout(() => {
            uiController.showMessage('Réseau Bayésien d\'Inflammation Chronique initialisé', 'success');
        }, 500);

    } catch (error) {
        console.error('Erreur lors de l\'initialisation de l\'application:', error);
        showErrorMessage('Erreur lors de l\'initialisation de l\'application');
    }
}

/**
 * Configure les gestionnaires de redimensionnement
 */
function setupResizeHandlers() {
    let resizeTimeout;

    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            visualizer.resize();
        }, 250);
    });
}

/**
 * Charge le modèle par défaut
 */
function loadDefaultModel() {
    // Charger automatiquement le modèle d'inflammation chronique
    setTimeout(() => {
        if (uiController && uiController.loadPreset) {
            uiController.loadPreset('inflammation');

            // Mettre à jour le sélecteur pour refléter le modèle chargé
            const presetSelector = document.getElementById('preset-selector');
            if (presetSelector) {
                presetSelector.value = 'inflammation';
            }
        }
    }, 1000); // Délai pour s'assurer que tous les modules sont initialisés
}

/**
 * Configure la prise en charge des modèles prédéfinis
 */
function setupPresetSupport() {
    // Mettre à jour la fonction loadPreset dans UIController
    const originalLoadPreset = uiController.loadPreset;

    uiController.loadPreset = function(presetName) {
        if (!presetName) return;

        try {
            const networkData = medicalData.getPresetNetwork(presetName);
            if (!networkData) {
                this.showMessage(`Modèle "${presetName}" non trouvé`, 'error');
                return;
            }

            // Vider le réseau actuel
            networkManager.clear();

            // Étape 1: Créer tous les nœuds d'abord avec les bonnes IDs
            const nodeIdMapping = new Map();
            Object.values(networkData.nodes).forEach(nodeData => {
                const node = networkManager.createNode({
                    name: nodeData.name,
                    type: nodeData.type,
                    states: nodeData.states,
                    position: nodeData.position
                });

                // Mapper l'ancien ID vers le nouveau
                nodeIdMapping.set(nodeData.id, node.id);

                // Mettre à jour directement les propriétés du nœud
                const networkNode = networkManager.nodes.get(node.id);
                networkNode.probabilities = nodeData.probabilities;
                networkNode.parents = [];
                networkNode.children = [];
            });

            // Étape 2: Créer les arêtes en utilisant les nouveaux IDs
            networkData.edges.forEach(edgeData => {
                const sourceId = nodeIdMapping.get(edgeData.from);
                const targetId = nodeIdMapping.get(edgeData.to);

                if (sourceId && targetId) {
                    const edge = networkManager.createEdge(sourceId, targetId);
                    if (!edge) {
                        console.warn(`Impossible de créer l'arête ${edgeData.from} -> ${edgeData.to}`);
                    }
                } else {
                    console.warn(`IDs non trouvés pour l'arête ${edgeData.from} -> ${edgeData.to}`);
                }
            });

            // Étape 3: Restaurer les probabilités originales après création des arêtes
            Object.values(networkData.nodes).forEach(originalNodeData => {
                const newNodeId = nodeIdMapping.get(originalNodeData.id);
                if (newNodeId) {
                    const networkNode = networkManager.nodes.get(newNodeId);
                    if (networkNode && originalNodeData.probabilities) {
                        networkNode.probabilities = originalNodeData.probabilities;
                    }
                }
            });

            // Étape 4: Mettre à jour la visualisation
            visualizer.drawNetwork({
                nodes: networkManager.nodes,
                edges: networkManager.edges
            });

            // Appliquer un layout et arrêter complètement la simulation
            setTimeout(() => {
                // Appliquer le layout hiérarchique
                visualizer.applyHierarchicalLayout();

                // S'assurer que la simulation est bien arrêtée
                setTimeout(() => {
                    visualizer.simulation.stop();
                    // Fixer toutes les positions définitivement
                    visualizer.nodes.forEach(node => {
                        node.fx = node.x;
                        node.fy = node.y;
                    });
                    visualizer.fitToScreen();
                }, 1500);
            }, 500);

            // Effacer les évidences et résultats
            this.clearAllEvidence();

            // Mettre à jour les statistiques
            this.updateStats();

            this.showMessage(`Modèle "${networkData.name}" chargé avec ${networkManager.nodes.size} nœuds et ${networkManager.edges.size} liens`, 'success');

            // Afficher des informations sur le modèle
            this.showModelInfo(networkData);

        } catch (error) {
            console.error('Erreur lors du chargement du modèle:', error);
            this.showMessage('Erreur lors du chargement du modèle', 'error');
        }
    };
}

/**
 * Configure les fonctionnalités d'analyse avancées
 */
function setupAdvancedAnalysis() {
    // Ajouter des méthodes d'analyse supplémentaires à UIController

    // Analyse de robustesse du réseau
    uiController.analyzeNetworkRobustness = function() {
        if (networkManager.nodes.size === 0) {
            this.showMessage('Aucun réseau à analyser', 'warning');
            return;
        }

        const stats = networkManager.getStats();
        const robustnessReport = {
            nodeCount: stats.nodeCount,
            edgeCount: stats.edgeCount,
            connectivity: stats.edgeCount / (stats.nodeCount * (stats.nodeCount - 1) / 2),
            isValid: stats.isValid,
            maxDepth: stats.maxDepth,
            criticalNodes: this.identifyCriticalNodes()
        };

        this.displayRobustnessReport(robustnessReport);
    };

    // Identifier les nœuds critiques
    uiController.identifyCriticalNodes = function() {
        const criticalNodes = [];

        for (const node of networkManager.nodes.values()) {
            const criticality = this.calculateNodeCriticality(node);
            if (criticality > 0.7) {
                criticalNodes.push({
                    id: node.id,
                    name: node.name,
                    criticality: criticality,
                    reason: this.getCriticalityReason(node, criticality)
                });
            }
        }

        return criticalNodes.sort((a, b) => b.criticality - a.criticality);
    };

    // Calculer la criticité d'un nœud
    uiController.calculateNodeCriticality = function(node) {
        let criticality = 0;

        // Facteur 1: Nombre de connexions
        const connectionScore = (node.parents.length + node.children.length) / 10;
        criticality += Math.min(connectionScore, 0.4);

        // Facteur 2: Position dans la hiérarchie
        if (node.parents.length === 0) criticality += 0.2; // Nœud racine
        if (node.children.length === 0) criticality += 0.2; // Nœud feuille

        // Facteur 3: Type de nœud
        const typeWeights = {
            'outcome': 0.3,
            'intermediate': 0.2,
            'risk_factor': 0.1,
            'biomarker': 0.1
        };
        criticality += typeWeights[node.type] || 0.1;

        return Math.min(criticality, 1.0);
    };

    // Obtenir la raison de la criticité
    uiController.getCriticalityReason = function(node, criticality) {
        if (node.type === 'outcome') return 'Nœud de résultat principal';
        if (node.parents.length === 0) return 'Nœud racine sans parents';
        if (node.children.length > 3) return 'Hub avec nombreuses connexions';
        if (node.children.length === 0) return 'Nœud terminal';
        return 'Nœud intermédiaire important';
    };

    // Afficher le rapport de robustesse
    uiController.displayRobustnessReport = function(report) {
        const analysisContent = document.getElementById('analysis-content');

        const reportHTML = `
            <div class="robustness-report">
                <h4>Analyse de Robustesse du Réseau</h4>

                <div class="metric-grid">
                    <div class="metric-item">
                        <div class="metric-value">${report.nodeCount}</div>
                        <div class="metric-label">Nœuds</div>
                    </div>
                    <div class="metric-item">
                        <div class="metric-value">${report.edgeCount}</div>
                        <div class="metric-label">Arêtes</div>
                    </div>
                    <div class="metric-item">
                        <div class="metric-value">${(report.connectivity * 100).toFixed(1)}%</div>
                        <div class="metric-label">Connectivité</div>
                    </div>
                    <div class="metric-item">
                        <div class="metric-value">${report.maxDepth}</div>
                        <div class="metric-label">Profondeur Max</div>
                    </div>
                </div>

                <div class="validation-status ${report.isValid ? 'valid' : 'invalid'}">
                    <i class="fas fa-${report.isValid ? 'check-circle' : 'exclamation-triangle'}"></i>
                    Réseau ${report.isValid ? 'valide' : 'invalide'} (DAG)
                </div>

                ${report.criticalNodes.length > 0 ? `
                    <div class="critical-nodes">
                        <h5>Nœuds Critiques</h5>
                        ${report.criticalNodes.map(node => `
                            <div class="critical-node-item">
                                <div class="node-info">
                                    <strong>${node.name}</strong>
                                    <small>${node.reason}</small>
                                </div>
                                <div class="criticality-score">
                                    ${(node.criticality * 100).toFixed(0)}%
                                </div>
                            </div>
                        `).join('')}
                    </div>
                ` : ''}
            </div>
        `;

        analysisContent.innerHTML = reportHTML;
        this.switchTab('analysis');
    };

    // Analyser l'impact de la suppression d'un nœud
    uiController.analyzeNodeRemovalImpact = function(nodeId) {
        const node = networkManager.nodes.get(nodeId);
        if (!node) return;

        const impactAnalysis = {
            removedNode: node.name,
            affectedParents: node.parents.length,
            affectedChildren: node.children.length,
            totalImpact: node.parents.length + node.children.length,
            wouldBreakNetwork: this.wouldBreakNetwork(nodeId)
        };

        return impactAnalysis;
    };

    // Vérifier si la suppression d'un nœud casserait le réseau
    uiController.wouldBreakNetwork = function(nodeId) {
        // Analyser si la suppression créerait des composants déconnectés
        const node = networkManager.nodes.get(nodeId);
        if (!node) return false;

        // Logique simplifiée - à développer pour une analyse plus poussée
        return node.children.length > 0 && node.parents.length > 0;
    };

    // Valider le réseau avec des cas cliniques
    uiController.validateWithClinicalCases = function() {
        const cases = medicalData.getClinicalCases('inflammation');
        if (cases.length === 0) {
            this.showMessage('Aucun cas clinique disponible', 'warning');
            return;
        }

        this.showLoading(true);

        try {
            const validationResults = [];

            cases.forEach(clinicalCase => {
                // Appliquer l'évidence du cas
                const beliefs = bayesianEngine.inferenceByEnumeration(
                    networkManager.nodes,
                    clinicalCase.evidence
                );

                // Analyser les résultats pour chaque résultat attendu
                const caseResult = {
                    name: clinicalCase.name,
                    description: clinicalCase.description,
                    evidence: clinicalCase.evidence,
                    results: []
                };

                Object.entries(clinicalCase.expectedOutcome).forEach(([nodeId, expectedState]) => {
                    const node = networkManager.nodes.get(nodeId);
                    if (node && beliefs[nodeId]) {
                        const nodeBeliefs = beliefs[nodeId];
                        const predictedStateIndex = nodeBeliefs.indexOf(Math.max(...nodeBeliefs));
                        const predictedState = node.states[predictedStateIndex];
                        const confidence = Math.max(...nodeBeliefs);

                        caseResult.results.push({
                            nodeName: node.name,
                            expected: expectedState,
                            predicted: predictedState,
                            confidence: confidence,
                            correct: expectedState === predictedState
                        });
                    }
                });

                validationResults.push(caseResult);
            });

            this.displayValidationResults(validationResults);

        } catch (error) {
            console.error('Erreur lors de la validation:', error);
            this.showMessage('Erreur lors de la validation clinique', 'error');
        } finally {
            this.showLoading(false);
        }
    };

    // Afficher les résultats de validation
    uiController.displayValidationResults = function(results) {
        const analysisContent = document.getElementById('analysis-content');

        const totalCases = results.length;
        const totalResults = results.reduce((sum, case_) => sum + case_.results.length, 0);
        const correctResults = results.reduce((sum, case_) =>
            sum + case_.results.filter(r => r.correct).length, 0);

        const accuracy = totalResults > 0 ? (correctResults / totalResults) * 100 : 0;

        const validationHTML = `
            <div class="validation-results">
                <h4>Validation Clinique</h4>

                <div class="validation-summary">
                    <div class="accuracy-score ${accuracy > 70 ? 'good' : accuracy > 50 ? 'fair' : 'poor'}">
                        <div class="score-value">${accuracy.toFixed(1)}%</div>
                        <div class="score-label">Précision Globale</div>
                    </div>
                    <div class="summary-stats">
                        <div>Cas testés: ${totalCases}</div>
                        <div>Prédictions: ${correctResults}/${totalResults} correctes</div>
                    </div>
                </div>

                <div class="case-results">
                    ${results.map(caseResult => `
                        <div class="case-result">
                            <h5>${caseResult.name}</h5>
                            <p class="case-description">${caseResult.description}</p>

                            <div class="case-evidence">
                                <strong>Évidence:</strong>
                                ${Object.entries(caseResult.evidence).map(([nodeId, state]) => {
                                    const node = networkManager.nodes.get(nodeId);
                                    return `<span class="evidence-tag">${node ? node.name : nodeId}: ${state}</span>`;
                                }).join('')}
                            </div>

                            <div class="case-predictions">
                                ${caseResult.results.map(result => `
                                    <div class="prediction-result ${result.correct ? 'correct' : 'incorrect'}">
                                        <div class="prediction-info">
                                            <strong>${result.nodeName}</strong>
                                            <div class="prediction-values">
                                                Attendu: ${result.expected} |
                                                Prédit: ${result.predicted}
                                                (${(result.confidence * 100).toFixed(1)}%)
                                            </div>
                                        </div>
                                        <div class="prediction-status">
                                            <i class="fas fa-${result.correct ? 'check' : 'times'}"></i>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

        analysisContent.innerHTML = validationHTML;
        this.switchTab('analysis');
    };

    // Afficher les informations sur le modèle
    uiController.showModelInfo = function(networkData) {
        if (!networkData.metadata) return;

        const infoHTML = `
            <div class="model-info-toast">
                <h4>${networkData.name}</h4>
                <p>${networkData.description}</p>
                ${networkData.metadata.references ? `
                    <div class="references">
                        <strong>Références:</strong>
                        <ul>
                            ${networkData.metadata.references.map(ref => `<li>${ref}</li>`).join('')}
                        </ul>
                    </div>
                ` : ''}
            </div>
        `;

        // Afficher dans un toast plus persistant
        const toast = document.createElement('div');
        toast.className = 'toast toast-info persistent';
        toast.innerHTML = infoHTML;

        document.body.appendChild(toast);

        // Fermeture manuelle
        toast.addEventListener('click', () => toast.remove());

        // Auto-suppression après 10 secondes
        setTimeout(() => {
            if (toast.parentNode) toast.remove();
        }, 10000);
    };

    // Ajouter des boutons d'analyse avancée
    addAdvancedAnalysisButtons();
}

/**
 * Ajoute les boutons d'analyse avancée
 */
function addAdvancedAnalysisButtons() {
    const analysisPanel = document.getElementById('analysis-content');

    // Ajouter des boutons avant le contenu existant
    const buttonsHTML = `
        <div class="advanced-analysis-buttons">
            <button class="btn btn-sm btn-outline" onclick="uiController.analyzeNetworkRobustness()">
                <i class="fas fa-shield-alt"></i>
                Robustesse
            </button>
            <button class="btn btn-sm btn-outline" onclick="uiController.validateWithClinicalCases()">
                <i class="fas fa-user-md"></i>
                Validation Clinique
            </button>
            <button class="btn btn-sm btn-outline" onclick="exportNetworkReport()">
                <i class="fas fa-file-export"></i>
                Rapport
            </button>
        </div>
    `;

    // Ajouter les styles pour les boutons
    if (!document.getElementById('advanced-analysis-styles')) {
        const styles = document.createElement('style');
        styles.id = 'advanced-analysis-styles';
        styles.textContent = `
            .advanced-analysis-buttons {
                display: flex;
                gap: 8px;
                margin-bottom: 20px;
                flex-wrap: wrap;
            }
            .metric-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(80px, 1fr));
                gap: 12px;
                margin: 16px 0;
            }
            .metric-item {
                text-align: center;
                padding: 12px;
                background: var(--bg-tertiary);
                border-radius: var(--radius-md);
            }
            .metric-value {
                font-size: 1.5em;
                font-weight: bold;
                color: var(--primary-color);
            }
            .metric-label {
                font-size: 0.8em;
                color: var(--text-secondary);
                margin-top: 4px;
            }
            .validation-status {
                padding: 12px;
                border-radius: var(--radius-md);
                margin: 16px 0;
                display: flex;
                align-items: center;
                gap: 8px;
                font-weight: 500;
            }
            .validation-status.valid {
                background: rgba(16, 185, 129, 0.1);
                color: var(--success-color);
            }
            .validation-status.invalid {
                background: rgba(239, 68, 68, 0.1);
                color: var(--danger-color);
            }
            .critical-nodes {
                margin-top: 20px;
            }
            .critical-node-item {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 8px 12px;
                background: var(--bg-tertiary);
                border-radius: var(--radius-sm);
                margin-bottom: 8px;
            }
            .criticality-score {
                font-weight: bold;
                color: var(--warning-color);
            }
            .validation-summary {
                display: flex;
                align-items: center;
                gap: 20px;
                margin-bottom: 20px;
                padding: 16px;
                background: var(--bg-tertiary);
                border-radius: var(--radius-md);
            }
            .accuracy-score {
                text-align: center;
                padding: 16px;
                border-radius: var(--radius-md);
                min-width: 100px;
            }
            .accuracy-score.good { background: rgba(16, 185, 129, 0.1); color: var(--success-color); }
            .accuracy-score.fair { background: rgba(245, 158, 11, 0.1); color: var(--warning-color); }
            .accuracy-score.poor { background: rgba(239, 68, 68, 0.1); color: var(--danger-color); }
            .score-value {
                font-size: 1.8em;
                font-weight: bold;
            }
            .score-label {
                font-size: 0.9em;
                margin-top: 4px;
            }
            .case-result {
                margin-bottom: 20px;
                padding: 16px;
                border: 1px solid var(--border-color);
                border-radius: var(--radius-md);
            }
            .case-description {
                color: var(--text-secondary);
                font-style: italic;
                margin: 8px 0;
            }
            .evidence-tag {
                display: inline-block;
                background: var(--primary-color);
                color: white;
                padding: 2px 8px;
                border-radius: var(--radius-sm);
                font-size: 0.8em;
                margin: 2px 4px 2px 0;
            }
            .prediction-result {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 8px;
                margin: 4px 0;
                border-radius: var(--radius-sm);
            }
            .prediction-result.correct {
                background: rgba(16, 185, 129, 0.1);
            }
            .prediction-result.incorrect {
                background: rgba(239, 68, 68, 0.1);
            }
            .prediction-values {
                font-size: 0.9em;
                color: var(--text-secondary);
            }
            .model-info-toast {
                padding: 20px;
                max-width: 400px;
            }
            .model-info-toast h4 {
                margin: 0 0 8px 0;
                color: var(--primary-color);
            }
            .model-info-toast .references {
                margin-top: 12px;
                font-size: 0.9em;
            }
            .model-info-toast ul {
                margin: 8px 0 0 20px;
            }
            .model-info-toast li {
                margin-bottom: 4px;
            }
            .toast.persistent {
                cursor: pointer;
                min-width: 400px;
            }
        `;
        document.head.appendChild(styles);
    }

    // Injecter les boutons au début du contenu d'analyse
    const existingContent = analysisPanel.innerHTML;
    analysisPanel.innerHTML = buttonsHTML + existingContent;
}

/**
 * Exporte un rapport complet du réseau
 */
function exportNetworkReport() {
    if (networkManager.nodes.size === 0) {
        uiController.showMessage('Aucun réseau à exporter', 'warning');
        return;
    }

    try {
        const stats = networkManager.getStats();
        const report = {
            metadata: {
                title: 'Rapport de Réseau Bayésien',
                generated: new Date().toLocaleString(),
                application: 'Réseau Bayésien - Inflammation Chronique'
            },
            network: {
                statistics: stats,
                validation: bayesianEngine.validateCPTs(networkManager.nodes),
                nodes: Array.from(networkManager.nodes.values()).map(node => ({
                    id: node.id,
                    name: node.name,
                    type: node.type,
                    states: node.states,
                    parentCount: node.parents.length,
                    childrenCount: node.children.length,
                    hasEvidence: node.evidence !== null
                }))
            }
        };

        // Créer un blob et télécharger
        const reportText = JSON.stringify(report, null, 2);
        const blob = new Blob([reportText], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = `rapport_reseau_${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        uiController.showMessage('Rapport exporté avec succès', 'success');

    } catch (error) {
        console.error('Erreur lors de l\'export:', error);
        uiController.showMessage('Erreur lors de l\'export du rapport', 'error');
    }
}

/**
 * Affiche un message d'erreur critique
 */
function showErrorMessage(message) {
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: #fee2e2;
        color: #dc2626;
        padding: 20px;
        border-radius: 8px;
        border: 1px solid #fecaca;
        box-shadow: 0 10px 25px rgba(0,0,0,0.1);
        z-index: 10000;
        max-width: 400px;
        text-align: center;
    `;
    errorDiv.innerHTML = `
        <h3 style="margin: 0 0 10px 0;">Erreur d'Initialisation</h3>
        <p style="margin: 0;">${message}</p>
        <button onclick="this.parentElement.remove(); location.reload();"
                style="margin-top: 15px; padding: 8px 16px; background: #dc2626; color: white; border: none; border-radius: 4px; cursor: pointer;">
            Recharger la Page
        </button>
    `;
    document.body.appendChild(errorDiv);
}

// Initialiser l'application quand le DOM est prêt
document.addEventListener('DOMContentLoaded', initializeApplication);

// Gestionnaire global d'erreurs
window.addEventListener('error', (event) => {
    console.error('Erreur JavaScript:', event.error);

    // Afficher une notification d'erreur à l'utilisateur
    if (window.uiController) {
        uiController.showMessage('Une erreur inattendue s\'est produite', 'error');
    }
});

// Export global pour le débogage
window.debugApp = {
    networkManager: () => networkManager,
    bayesianEngine: () => bayesianEngine,
    visualizer: () => visualizer,
    uiController: () => uiController,
    medicalData: () => medicalData
};