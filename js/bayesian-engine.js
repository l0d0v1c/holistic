/**
 * Module d'inférence bayésienne
 * Implémente les algorithmes de calcul de probabilités conditionnelles
 */

class BayesianEngine {
    constructor() {
        this.cache = new Map();
        this.cacheEnabled = true;
    }

    /**
     * Effectue l'inférence bayésienne par énumération
     * @param {Map} nodes - Nœuds du réseau
     * @param {Object} evidence - Observations {nodeId: state}
     * @returns {Object} Croyances calculées {nodeId: [probabilities]}
     */
    inferenceByEnumeration(nodes, evidence = {}) {
        const cacheKey = this._generateCacheKey(nodes, evidence);

        if (this.cacheEnabled && this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        const beliefs = {};
        const nodeArray = Array.from(nodes.values());

        // Pour chaque nœud sans évidence, calculer ses croyances
        for (const node of nodeArray) {
            if (evidence[node.id] !== undefined) {
                // Nœud avec évidence - probabilité certaine
                beliefs[node.id] = node.states.map((state, index) =>
                    state === evidence[node.id] ? 1.0 : 0.0
                );
                continue;
            }

            const nodeBeliefs = new Array(node.states.length).fill(0);

            // Calculer P(node=state|evidence) pour chaque état
            for (let stateIndex = 0; stateIndex < node.states.length; stateIndex++) {
                const state = node.states[stateIndex];

                // Configuration complète incluant ce nœud
                const configuration = {
                    ...evidence,
                    [node.id]: state
                };

                // Calculer P(configuration)
                const probability = this._calculateJointProbability(nodes, configuration);
                nodeBeliefs[stateIndex] = probability;
            }

            // Normaliser les probabilités
            const sum = nodeBeliefs.reduce((a, b) => a + b, 0);
            if (sum > 0) {
                for (let i = 0; i < nodeBeliefs.length; i++) {
                    nodeBeliefs[i] /= sum;
                }
            } else {
                // Si somme nulle, distribution uniforme
                nodeBeliefs.fill(1.0 / node.states.length);
            }

            beliefs[node.id] = nodeBeliefs;
        }

        // Mettre en cache le résultat
        if (this.cacheEnabled) {
            this.cache.set(cacheKey, beliefs);
        }

        return beliefs;
    }

    /**
     * Inférence par élimination de variables (plus efficace pour grands réseaux)
     * @param {Map} nodes - Nœuds du réseau
     * @param {Object} evidence - Observations
     * @param {string} queryNode - Nœud à interroger
     * @returns {Array} Probabilités du nœud interrogé
     */
    inferenceByVariableElimination(nodes, evidence, queryNode) {
        // Implémentation simplifiée - utilise l'énumération pour le POC
        const beliefs = this.inferenceByEnumeration(nodes, evidence);
        return beliefs[queryNode] || [];
    }

    /**
     * Calcule les probabilités marginales de tous les nœuds
     * @param {Map} nodes - Nœuds du réseau
     * @returns {Object} Probabilités marginales
     */
    calculateMarginals(nodes) {
        return this.inferenceByEnumeration(nodes, {});
    }

    /**
     * Met à jour les croyances après définition d'évidence
     * @param {Map} nodes - Nœuds du réseau
     * @param {Object} evidence - Observations
     */
    updateBeliefs(nodes, evidence) {
        const beliefs = this.inferenceByEnumeration(nodes, evidence);

        // Mettre à jour les nœuds avec leurs nouvelles croyances
        for (const [nodeId, nodeBeliefs] of Object.entries(beliefs)) {
            const node = nodes.get(nodeId);
            if (node) {
                node.beliefs = nodeBeliefs;
            }
        }

        return beliefs;
    }

    /**
     * Calcule la probabilité jointe d'une configuration complète
     * @param {Map} nodes - Nœuds du réseau
     * @param {Object} configuration - Configuration {nodeId: state}
     * @returns {number} Probabilité jointe
     */
    jointProbability(nodes, configuration) {
        return this._calculateJointProbability(nodes, configuration);
    }

    /**
     * Analyse de sensibilité : impact d'un nœud sur un autre
     * @param {Map} nodes - Nœuds du réseau
     * @param {string} sourceNodeId - Nœud source
     * @param {string} targetNodeId - Nœud cible
     * @param {Object} baseEvidence - Évidence de base
     * @returns {Array} Résultats de l'analyse
     */
    sensitivityAnalysis(nodes, sourceNodeId, targetNodeId, baseEvidence = {}) {
        const sourceNode = nodes.get(sourceNodeId);
        const targetNode = nodes.get(targetNodeId);

        if (!sourceNode || !targetNode) {
            throw new Error('Nœuds source ou cible invalides');
        }

        const results = [];

        // Tester chaque état du nœud source
        for (const sourceState of sourceNode.states) {
            const evidence = {
                ...baseEvidence,
                [sourceNodeId]: sourceState
            };

            const beliefs = this.inferenceByEnumeration(nodes, evidence);
            const targetBeliefs = beliefs[targetNodeId];

            results.push({
                sourceState,
                targetBeliefs: [...targetBeliefs],
                mostLikelyState: targetNode.states[this._argMax(targetBeliefs)],
                confidence: Math.max(...targetBeliefs)
            });
        }

        return results;
    }

    /**
     * Calcule la divergence KL entre deux distributions
     * @param {Array} p - Première distribution
     * @param {Array} q - Seconde distribution
     * @returns {number} Divergence KL
     */
    klDivergence(p, q) {
        if (p.length !== q.length) {
            throw new Error('Les distributions doivent avoir la même taille');
        }

        let divergence = 0;
        for (let i = 0; i < p.length; i++) {
            if (p[i] > 0 && q[i] > 0) {
                divergence += p[i] * Math.log(p[i] / q[i]);
            }
        }

        return divergence;
    }

    /**
     * Calcule l'entropie d'une distribution
     * @param {Array} probabilities - Distribution de probabilités
     * @returns {number} Entropie
     */
    entropy(probabilities) {
        let entropy = 0;
        for (const p of probabilities) {
            if (p > 0) {
                entropy -= p * Math.log2(p);
            }
        }
        return entropy;
    }

    /**
     * Calcule l'information mutuelle entre deux nœuds
     * @param {Map} nodes - Nœuds du réseau
     * @param {string} nodeId1 - Premier nœud
     * @param {string} nodeId2 - Second nœud
     * @returns {number} Information mutuelle
     */
    mutualInformation(nodes, nodeId1, nodeId2) {
        const node1 = nodes.get(nodeId1);
        const node2 = nodes.get(nodeId2);

        if (!node1 || !node2) {
            throw new Error('Nœuds invalides');
        }

        let mi = 0;

        // Calculer MI = Σ P(x,y) * log(P(x,y) / (P(x) * P(y)))
        for (let i = 0; i < node1.states.length; i++) {
            for (let j = 0; j < node2.states.length; j++) {
                const config = {
                    [nodeId1]: node1.states[i],
                    [nodeId2]: node2.states[j]
                };

                const jointProb = this._calculateJointProbability(nodes, config);

                const marginal1 = this._calculateJointProbability(nodes, {[nodeId1]: node1.states[i]});
                const marginal2 = this._calculateJointProbability(nodes, {[nodeId2]: node2.states[j]});

                if (jointProb > 0 && marginal1 > 0 && marginal2 > 0) {
                    mi += jointProb * Math.log2(jointProb / (marginal1 * marginal2));
                }
            }
        }

        return mi;
    }

    /**
     * Valide la cohérence des tables de probabilités conditionnelles
     * @param {Map} nodes - Nœuds du réseau
     * @returns {Object} Rapport de validation
     */
    validateCPTs(nodes) {
        const report = {
            isValid: true,
            errors: [],
            warnings: []
        };

        for (const node of nodes.values()) {
            const nodeErrors = this._validateNodeCPT(node);
            if (nodeErrors.length > 0) {
                report.isValid = false;
                report.errors.push({
                    nodeId: node.id,
                    nodeName: node.name,
                    errors: nodeErrors
                });
            }
        }

        return report;
    }

    /**
     * Optimise les tables de probabilités conditionnelles avec EM
     * @param {Map} nodes - Nœuds du réseau
     * @param {Array} data - Données d'observation
     * @param {number} maxIterations - Nombre maximum d'itérations
     * @returns {Object} Résultat de l'optimisation
     */
    optimizeCPTsWithEM(nodes, data, maxIterations = 100) {
        // Implémentation simplifiée de l'algorithme EM
        let converged = false;
        let iteration = 0;
        let logLikelihood = -Infinity;

        while (!converged && iteration < maxIterations) {
            const oldLogLikelihood = logLikelihood;

            // E-step: calculer les probabilités manquantes
            const completedData = this._eStep(nodes, data);

            // M-step: mettre à jour les CPTs
            this._mStep(nodes, completedData);

            // Calculer la vraisemblance
            logLikelihood = this._calculateLogLikelihood(nodes, data);

            // Vérifier la convergence
            converged = Math.abs(logLikelihood - oldLogLikelihood) < 1e-6;
            iteration++;
        }

        return {
            converged,
            iterations: iteration,
            finalLogLikelihood: logLikelihood
        };
    }

    /**
     * Vide le cache des calculs
     */
    clearCache() {
        this.cache.clear();
    }

    /**
     * Active ou désactive le cache
     * @param {boolean} enabled - État du cache
     */
    setCacheEnabled(enabled) {
        this.cacheEnabled = enabled;
        if (!enabled) {
            this.clearCache();
        }
    }

    // Méthodes privées

    /**
     * Calcule la probabilité jointe d'une configuration
     * @param {Map} nodes - Nœuds du réseau
     * @param {Object} configuration - Configuration
     * @returns {number} Probabilité jointe
     */
    _calculateJointProbability(nodes, configuration) {
        let probability = 1.0;

        for (const node of nodes.values()) {
            const nodeState = configuration[node.id];
            if (nodeState === undefined) continue;

            const stateIndex = node.states.indexOf(nodeState);
            if (stateIndex === -1) continue;

            let nodeProb;

            if (node.parents.length === 0) {
                // Nœud racine - probabilité marginale
                nodeProb = node.probabilities.marginal[stateIndex];
            } else {
                // Nœud avec parents - probabilité conditionnelle
                const parentConfig = this._getParentConfiguration(node, configuration);
                const condProbs = node.probabilities.conditional[parentConfig];

                if (condProbs) {
                    nodeProb = condProbs[stateIndex];
                } else {
                    // Configuration parente non trouvée - probabilité uniforme
                    nodeProb = 1.0 / node.states.length;
                }
            }

            probability *= nodeProb || 0;
        }

        return probability;
    }

    /**
     * Génère la configuration des parents pour un nœud
     * @param {Object} node - Nœud
     * @param {Object} configuration - Configuration globale
     * @returns {string} Configuration des parents
     */
    _getParentConfiguration(node, configuration) {
        return node.parents
            .map(parentId => `${parentId}=${configuration[parentId]}`)
            .join(',');
    }

    /**
     * Génère une clé de cache pour une requête
     * @param {Map} nodes - Nœuds
     * @param {Object} evidence - Évidence
     * @returns {string} Clé de cache
     */
    _generateCacheKey(nodes, evidence) {
        const nodeHash = Array.from(nodes.keys()).sort().join(',');
        const evidenceHash = Object.keys(evidence)
            .sort()
            .map(key => `${key}=${evidence[key]}`)
            .join(',');

        return `${nodeHash}|${evidenceHash}`;
    }

    /**
     * Trouve l'index de la valeur maximale
     * @param {Array} array - Tableau de valeurs
     * @returns {number} Index de la valeur maximale
     */
    _argMax(array) {
        let maxIndex = 0;
        let maxValue = array[0];

        for (let i = 1; i < array.length; i++) {
            if (array[i] > maxValue) {
                maxValue = array[i];
                maxIndex = i;
            }
        }

        return maxIndex;
    }

    /**
     * Valide la table de probabilités d'un nœud
     * @param {Object} node - Nœud à valider
     * @returns {Array} Liste des erreurs
     */
    _validateNodeCPT(node) {
        const errors = [];

        if (node.parents.length === 0) {
            // Nœud racine
            const marginal = node.probabilities.marginal;
            if (!marginal || !Array.isArray(marginal)) {
                errors.push('Probabilités marginales manquantes');
            } else {
                const sum = marginal.reduce((a, b) => a + b, 0);
                if (Math.abs(sum - 1.0) > 1e-6) {
                    errors.push(`Probabilités marginales ne somment pas à 1 (somme: ${sum})`);
                }
            }
        } else {
            // Nœud avec parents
            const conditional = node.probabilities.conditional;
            if (!conditional || typeof conditional !== 'object') {
                errors.push('Probabilités conditionnelles manquantes');
            } else {
                for (const [config, probs] of Object.entries(conditional)) {
                    if (!Array.isArray(probs)) {
                        errors.push(`Probabilités invalides pour la configuration ${config}`);
                        continue;
                    }

                    const sum = probs.reduce((a, b) => a + b, 0);
                    if (Math.abs(sum - 1.0) > 1e-6) {
                        errors.push(`Probabilités pour ${config} ne somment pas à 1 (somme: ${sum})`);
                    }
                }
            }
        }

        return errors;
    }

    /**
     * E-step de l'algorithme EM
     * @param {Map} nodes - Nœuds
     * @param {Array} data - Données
     * @returns {Array} Données complétées
     */
    _eStep(nodes, data) {
        // Implémentation simplifiée - retourne les données telles quelles
        return data;
    }

    /**
     * M-step de l'algorithme EM
     * @param {Map} nodes - Nœuds
     * @param {Array} data - Données complétées
     */
    _mStep(nodes, data) {
        // Implémentation simplifiée - ne modifie pas les CPTs
    }

    /**
     * Calcule la log-vraisemblance des données
     * @param {Map} nodes - Nœuds
     * @param {Array} data - Données
     * @returns {number} Log-vraisemblance
     */
    _calculateLogLikelihood(nodes, data) {
        let logLikelihood = 0;

        for (const observation of data) {
            const probability = this._calculateJointProbability(nodes, observation);
            if (probability > 0) {
                logLikelihood += Math.log(probability);
            }
        }

        return logLikelihood;
    }
}

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = BayesianEngine;
} else {
    window.BayesianEngine = BayesianEngine;
}