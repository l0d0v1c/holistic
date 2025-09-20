/**
 * Module de gestion du réseau bayésien
 * Gère la création, modification et validation des nœuds et arêtes
 */

class NetworkManager {
    constructor() {
        this.nodeCounter = 0;
        this.nodes = new Map();
        this.edges = new Map();
        this.listeners = new Map();
    }

    /**
     * Crée un nouveau nœud
     * @param {Object} nodeData - Données du nœud
     * @returns {Object} Nœud créé
     */
    createNode(nodeData) {
        const nodeId = `node_${++this.nodeCounter}`;

        const node = {
            id: nodeId,
            name: nodeData.name || `Nœud ${this.nodeCounter}`,
            type: nodeData.type || 'intermediate',
            states: nodeData.states || ['absent', 'présent'],
            position: nodeData.position || { x: 300, y: 200 },
            probabilities: this._initializeProbabilities(nodeData.states || ['absent', 'présent']),
            parents: [],
            children: [],
            evidence: null,
            beliefs: null,
            color: this._getNodeColor(nodeData.type || 'intermediate'),
            created: new Date(),
            modified: new Date()
        };

        this.nodes.set(nodeId, node);
        this._emit('nodeCreated', { node });

        return node;
    }

    /**
     * Supprime un nœud et toutes ses connexions
     * @param {string} nodeId - ID du nœud à supprimer
     */
    deleteNode(nodeId) {
        const node = this.nodes.get(nodeId);
        if (!node) return false;

        // Supprimer toutes les arêtes liées à ce nœud
        const edgesToDelete = [];
        for (const [edgeId, edge] of this.edges) {
            if (edge.from === nodeId || edge.to === nodeId) {
                edgesToDelete.push(edgeId);
            }
        }

        edgesToDelete.forEach(edgeId => this.deleteEdge(edgeId));

        // Mettre à jour les références dans les autres nœuds
        node.parents.forEach(parentId => {
            const parent = this.nodes.get(parentId);
            if (parent) {
                parent.children = parent.children.filter(id => id !== nodeId);
            }
        });

        node.children.forEach(childId => {
            const child = this.nodes.get(childId);
            if (child) {
                child.parents = child.parents.filter(id => id !== nodeId);
                // Réinitialiser les probabilités du child
                child.probabilities = this._initializeProbabilities(child.states, child.parents);
            }
        });

        this.nodes.delete(nodeId);
        this._emit('nodeDeleted', { nodeId, node });

        return true;
    }

    /**
     * Met à jour un nœud
     * @param {string} nodeId - ID du nœud
     * @param {Object} updates - Mises à jour à appliquer
     */
    updateNode(nodeId, updates) {
        const node = this.nodes.get(nodeId);
        if (!node) return false;

        const oldNode = { ...node };

        // Appliquer les mises à jour
        Object.assign(node, updates, {
            modified: new Date()
        });

        // Si les états ont changé, réinitialiser les probabilités
        if (updates.states) {
            node.probabilities = this._initializeProbabilities(node.states, node.parents);
            node.beliefs = null;
            node.evidence = null;
        }

        this._emit('nodeUpdated', { nodeId, node, oldNode });
        return true;
    }

    /**
     * Crée une arête entre deux nœuds
     * @param {string} fromId - ID du nœud parent
     * @param {string} toId - ID du nœud enfant
     * @returns {Object|null} Arête créée ou null si invalide
     */
    createEdge(fromId, toId) {
        const fromNode = this.nodes.get(fromId);
        const toNode = this.nodes.get(toId);

        if (!fromNode || !toNode) {
            console.error('Nœuds invalides pour créer une arête');
            return null;
        }

        if (fromId === toId) {
            console.error('Auto-boucles non autorisées');
            return null;
        }

        // Vérifier si l'arête existe déjà
        const existingEdge = this._findEdge(fromId, toId);
        if (existingEdge) {
            console.error('Arête déjà existante');
            return null;
        }

        // Vérifier que cela ne crée pas de cycle
        if (this._wouldCreateCycle(fromId, toId)) {
            console.error('Cette arête créerait un cycle');
            return null;
        }

        const edgeId = `edge_${fromId}_${toId}`;
        const edge = {
            id: edgeId,
            from: fromId,
            to: toId,
            strength: 1.0,
            created: new Date()
        };

        this.edges.set(edgeId, edge);

        // Mettre à jour les références de parenté
        fromNode.children.push(toId);
        toNode.parents.push(fromId);

        // Réinitialiser les probabilités du nœud enfant
        toNode.probabilities = this._initializeProbabilities(toNode.states, toNode.parents);
        toNode.beliefs = null;
        toNode.evidence = null;

        this._emit('edgeCreated', { edge });
        return edge;
    }

    /**
     * Supprime une arête
     * @param {string} edgeId - ID de l'arête à supprimer
     */
    deleteEdge(edgeId) {
        const edge = this.edges.get(edgeId);
        if (!edge) return false;

        const fromNode = this.nodes.get(edge.from);
        const toNode = this.nodes.get(edge.to);

        if (fromNode) {
            fromNode.children = fromNode.children.filter(id => id !== edge.to);
        }

        if (toNode) {
            toNode.parents = toNode.parents.filter(id => id !== edge.from);
            // Réinitialiser les probabilités
            toNode.probabilities = this._initializeProbabilities(toNode.states, toNode.parents);
            toNode.beliefs = null;
            toNode.evidence = null;
        }

        this.edges.delete(edgeId);
        this._emit('edgeDeleted', { edgeId, edge });
        return true;
    }

    /**
     * Valide que le graphe est un DAG (Directed Acyclic Graph)
     * @returns {boolean} True si le graphe est valide
     */
    validateDAG() {
        const visited = new Set();
        const recStack = new Set();

        const hasCycleDFS = (nodeId) => {
            visited.add(nodeId);
            recStack.add(nodeId);

            const node = this.nodes.get(nodeId);
            if (node) {
                for (const childId of node.children) {
                    if (!visited.has(childId)) {
                        if (hasCycleDFS(childId)) return true;
                    } else if (recStack.has(childId)) {
                        return true; // Cycle détecté
                    }
                }
            }

            recStack.delete(nodeId);
            return false;
        };

        // Vérifier tous les nœuds
        for (const nodeId of this.nodes.keys()) {
            if (!visited.has(nodeId)) {
                if (hasCycleDFS(nodeId)) return false;
            }
        }

        return true;
    }

    /**
     * Obtient l'ordre topologique des nœuds
     * @returns {Array} Liste des IDs de nœuds dans l'ordre topologique
     */
    getTopologicalOrder() {
        const visited = new Set();
        const stack = [];

        const topologicalSortDFS = (nodeId) => {
            visited.add(nodeId);

            const node = this.nodes.get(nodeId);
            if (node) {
                for (const childId of node.children) {
                    if (!visited.has(childId)) {
                        topologicalSortDFS(childId);
                    }
                }
            }

            stack.push(nodeId);
        };

        // Visiter tous les nœuds
        for (const nodeId of this.nodes.keys()) {
            if (!visited.has(nodeId)) {
                topologicalSortDFS(nodeId);
            }
        }

        return stack.reverse();
    }

    /**
     * Sérialise le réseau en JSON
     * @returns {string} Représentation JSON du réseau
     */
    serialize() {
        const networkData = {
            version: '1.0',
            created: new Date(),
            nodes: Array.from(this.nodes.values()),
            edges: Array.from(this.edges.values()),
            metadata: {
                nodeCount: this.nodes.size,
                edgeCount: this.edges.size,
                isValid: this.validateDAG()
            }
        };

        return JSON.stringify(networkData, null, 2);
    }

    /**
     * Désérialise un réseau depuis JSON
     * @param {string} jsonData - Données JSON du réseau
     * @returns {boolean} True si la désérialisation a réussi
     */
    deserialize(jsonData) {
        try {
            const networkData = JSON.parse(jsonData);

            // Vider le réseau actuel
            this.clear();

            // Restaurer les nœuds
            networkData.nodes.forEach(nodeData => {
                this.nodes.set(nodeData.id, nodeData);
                // Mettre à jour le compteur de nœuds
                const nodeNum = parseInt(nodeData.id.split('_')[1]);
                if (nodeNum >= this.nodeCounter) {
                    this.nodeCounter = nodeNum;
                }
            });

            // Restaurer les arêtes
            networkData.edges.forEach(edgeData => {
                this.edges.set(edgeData.id, edgeData);
            });

            this._emit('networkLoaded', { networkData });
            return true;

        } catch (error) {
            console.error('Erreur lors de la désérialisation:', error);
            return false;
        }
    }

    /**
     * Vide complètement le réseau
     */
    clear() {
        this.nodes.clear();
        this.edges.clear();
        this.nodeCounter = 0;
        this._emit('networkCleared');
    }

    /**
     * Obtient les statistiques du réseau
     * @returns {Object} Statistiques du réseau
     */
    getStats() {
        const rootNodes = Array.from(this.nodes.values()).filter(node => node.parents.length === 0);
        const leafNodes = Array.from(this.nodes.values()).filter(node => node.children.length === 0);

        return {
            nodeCount: this.nodes.size,
            edgeCount: this.edges.size,
            rootNodes: rootNodes.length,
            leafNodes: leafNodes.length,
            isValid: this.validateDAG(),
            maxDepth: this._calculateMaxDepth(),
            nodesWithEvidence: Array.from(this.nodes.values()).filter(node => node.evidence !== null).length
        };
    }

    /**
     * Recherche de nœuds par nom ou type
     * @param {string} query - Terme de recherche
     * @returns {Array} Nœuds correspondants
     */
    searchNodes(query) {
        const lowercaseQuery = query.toLowerCase();
        return Array.from(this.nodes.values()).filter(node =>
            node.name.toLowerCase().includes(lowercaseQuery) ||
            node.type.toLowerCase().includes(lowercaseQuery) ||
            node.states.some(state => state.toLowerCase().includes(lowercaseQuery))
        );
    }

    // Méthodes d'événements
    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
    }

    off(event, callback) {
        if (this.listeners.has(event)) {
            const callbacks = this.listeners.get(event);
            const index = callbacks.indexOf(callback);
            if (index > -1) {
                callbacks.splice(index, 1);
            }
        }
    }

    _emit(event, data) {
        if (this.listeners.has(event)) {
            this.listeners.get(event).forEach(callback => callback(data));
        }
    }

    // Méthodes privées

    /**
     * Initialise les probabilités d'un nœud
     * @param {Array} states - États du nœud
     * @param {Array} parents - Parents du nœud
     * @returns {Object} Probabilités initialisées
     */
    _initializeProbabilities(states, parents = []) {
        if (parents.length === 0) {
            // Nœud racine - probabilités marginales uniformes
            const uniformProb = 1.0 / states.length;
            return {
                marginal: new Array(states.length).fill(uniformProb)
            };
        } else {
            // Nœud avec parents - probabilités conditionnelles
            const conditional = {};
            const parentNodes = parents.map(id => this.nodes.get(id)).filter(Boolean);

            if (parentNodes.length > 0) {
                const combinations = this._generateParentCombinations(parentNodes);
                combinations.forEach(combination => {
                    const uniformProb = 1.0 / states.length;
                    conditional[combination] = new Array(states.length).fill(uniformProb);
                });
            }

            return { conditional };
        }
    }

    /**
     * Génère toutes les combinaisons d'états des parents
     * @param {Array} parentNodes - Nœuds parents
     * @returns {Array} Combinaisons d'états
     */
    _generateParentCombinations(parentNodes) {
        if (parentNodes.length === 0) return [''];

        const combinations = [];

        const generateRecursive = (index, current) => {
            if (index === parentNodes.length) {
                combinations.push(current);
                return;
            }

            const parent = parentNodes[index];
            parent.states.forEach(state => {
                const newCombination = current === '' ?
                    `${parent.id}=${state}` :
                    `${current},${parent.id}=${state}`;
                generateRecursive(index + 1, newCombination);
            });
        };

        generateRecursive(0, '');
        return combinations;
    }

    /**
     * Vérifie si ajouter une arête créerait un cycle
     * @param {string} fromId - ID du nœud parent
     * @param {string} toId - ID du nœud enfant
     * @returns {boolean} True si cela créerait un cycle
     */
    _wouldCreateCycle(fromId, toId) {
        // Créer une copie temporaire du graphe avec la nouvelle arête
        const tempGraph = new Map();

        for (const [nodeId, node] of this.nodes) {
            tempGraph.set(nodeId, [...node.children]);
        }

        // Ajouter la nouvelle arête temporairement
        if (!tempGraph.has(fromId)) tempGraph.set(fromId, []);
        tempGraph.get(fromId).push(toId);

        // Effectuer une recherche DFS pour détecter un cycle
        const visited = new Set();
        const recStack = new Set();

        const hasCycleDFS = (nodeId) => {
            visited.add(nodeId);
            recStack.add(nodeId);

            const children = tempGraph.get(nodeId) || [];
            for (const childId of children) {
                if (!visited.has(childId)) {
                    if (hasCycleDFS(childId)) return true;
                } else if (recStack.has(childId)) {
                    return true;
                }
            }

            recStack.delete(nodeId);
            return false;
        };

        return hasCycleDFS(fromId);
    }

    /**
     * Trouve une arête entre deux nœuds
     * @param {string} fromId - ID du nœud parent
     * @param {string} toId - ID du nœud enfant
     * @returns {Object|null} Arête trouvée ou null
     */
    _findEdge(fromId, toId) {
        for (const edge of this.edges.values()) {
            if (edge.from === fromId && edge.to === toId) {
                return edge;
            }
        }
        return null;
    }

    /**
     * Calcule la profondeur maximale du réseau
     * @returns {number} Profondeur maximale
     */
    _calculateMaxDepth() {
        let maxDepth = 0;

        const calculateDepth = (nodeId, currentDepth) => {
            maxDepth = Math.max(maxDepth, currentDepth);
            const node = this.nodes.get(nodeId);
            if (node) {
                node.children.forEach(childId => {
                    calculateDepth(childId, currentDepth + 1);
                });
            }
        };

        // Commencer par les nœuds racines
        const rootNodes = Array.from(this.nodes.values()).filter(node => node.parents.length === 0);
        rootNodes.forEach(node => calculateDepth(node.id, 0));

        return maxDepth;
    }

    /**
     * Obtient la couleur d'un nœud selon son type
     * @param {string} type - Type du nœud
     * @returns {string} Couleur hexadécimale
     */
    _getNodeColor(type) {
        const colors = {
            'risk_factor': '#3b82f6',    // Bleu
            'intermediate': '#ef4444',   // Rouge
            'outcome': '#10b981',        // Vert
            'biomarker': '#f59e0b'       // Orange
        };
        return colors[type] || '#6b7280'; // Gris par défaut
    }
}

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = NetworkManager;
} else {
    window.NetworkManager = NetworkManager;
}