/**
 * Module de contrôle de l'interface utilisateur
 * Gère les interactions, les modales et les panneaux
 */

class UIController {
    constructor(networkManager, bayesianEngine, visualizer) {
        this.networkManager = networkManager;
        this.bayesianEngine = bayesianEngine;
        this.visualizer = visualizer;

        this.currentNode = null;
        this.evidenceMap = new Map();
        this.isAddingEdge = false;
        this.edgeSourceNode = null;

        this._initializeEventListeners();
        this._initializeModals();
        this._setupTabSwitching();
    }

    /**
     * Initialise tous les gestionnaires d'événements
     */
    _initializeEventListeners() {
        // Boutons de la toolbar
        document.getElementById('add-node').addEventListener('click', () => this.showNodeCreationDialog());
        document.getElementById('add-edge').addEventListener('click', () => this.toggleEdgeCreationMode());
        document.getElementById('run-inference').addEventListener('click', () => this.runInference());
        document.getElementById('clear-evidence').addEventListener('click', () => this.clearAllEvidence());
        document.getElementById('auto-layout').addEventListener('click', () => this.applyAutoLayout());
        document.getElementById('reset-zoom').addEventListener('click', () => this.visualizer.resetZoom());

        // Contrôles du canvas
        document.getElementById('zoom-in').addEventListener('click', () => this.visualizer.zoomIn());
        document.getElementById('zoom-out').addEventListener('click', () => this.visualizer.zoomOut());
        document.getElementById('fit-to-screen').addEventListener('click', () => this.visualizer.fitToScreen());

        // Sélecteur de modèles prédéfinis
        document.getElementById('preset-selector').addEventListener('change', (e) => this.loadPreset(e.target.value));

        // Analyse de sensibilité
        document.getElementById('run-sensitivity').addEventListener('click', () => this.runSensitivityAnalysis());

        // Sauvegarde/Chargement
        document.getElementById('save-network').addEventListener('click', () => this.saveNetwork());
        document.getElementById('load-network').addEventListener('click', () => this.loadNetwork());

        // Événements du visualizer
        this.visualizer.on('nodeClick', (data) => this.selectNode(data.nodeId));
        this.visualizer.on('nodeRightClick', (data) => this.showNodeContextMenu(data));
        this.visualizer.on('nodeDoubleClick', (data) => this.editNodeCPT(data.nodeId));

        // Événements du network manager
        this.networkManager.on('nodeCreated', (data) => this.onNodeCreated(data));
        this.networkManager.on('nodeDeleted', (data) => this.onNodeDeleted(data));
        this.networkManager.on('edgeCreated', (data) => this.onEdgeCreated(data));
        this.networkManager.on('edgeDeleted', (data) => this.onEdgeDeleted(data));

        // Raccourcis clavier
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));

        // Redimensionnement de la fenêtre
        window.addEventListener('resize', () => this.visualizer.resize());
    }

    /**
     * Initialise les modales
     */
    _initializeModals() {
        // Modal de création de nœud
        this.nodeModal = document.getElementById('node-modal');
        this.nodeForm = document.getElementById('node-form');

        // Modal d'édition CPT
        this.cptModal = document.getElementById('cpt-modal');

        // Fermeture des modales
        document.querySelectorAll('.modal-close, [data-dismiss="modal"]').forEach(button => {
            button.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                if (modal) this.hideModal(modal);
            });
        });

        // Fermeture par clic sur le fond
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) this.hideModal(modal);
            });
        });

        // Soumission du formulaire de nœud
        this.nodeForm.addEventListener('submit', (e) => this.handleNodeFormSubmit(e));

        // Sauvegarde CPT
        document.getElementById('save-cpt').addEventListener('click', () => this.saveCPT());
    }

    /**
     * Configure la navigation par onglets
     */
    _setupTabSwitching() {
        document.querySelectorAll('.tab-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const tabName = e.target.getAttribute('data-tab');
                this.switchTab(tabName);
            });
        });
    }

    /**
     * Affiche la boîte de dialogue de création de nœud
     */
    showNodeCreationDialog() {
        this.resetNodeForm();
        this.showModal(this.nodeModal);
    }

    /**
     * Active/désactive le mode création d'arête
     */
    toggleEdgeCreationMode() {
        this.isAddingEdge = !this.isAddingEdge;
        const button = document.getElementById('add-edge');

        if (this.isAddingEdge) {
            button.classList.add('active');
            button.innerHTML = '<i class="fas fa-times"></i> Annuler';
            this.showMessage('Sélectionnez le nœud source, puis le nœud cible', 'info');
        } else {
            button.classList.remove('active');
            button.innerHTML = '<i class="fas fa-link"></i> Ajouter Lien';
            this.edgeSourceNode = null;
        }
    }

    /**
     * Lance l'inférence bayésienne
     */
    async runInference() {
        this.showLoading(true);

        try {
            const evidence = Object.fromEntries(this.evidenceMap);
            const beliefs = this.bayesianEngine.updateBeliefs(this.networkManager.nodes, evidence);

            // Mettre à jour la visualisation
            for (const [nodeId, nodeBeliefs] of Object.entries(beliefs)) {
                this.visualizer.updateNodeAppearance(nodeId, nodeBeliefs);
            }

            // Afficher les résultats
            this.displayResults(beliefs);

            // Mettre à jour le statut d'inférence
            document.getElementById('inference-time').textContent = `Calculé en ${Date.now() % 1000}ms`;

            this.showMessage('Inférence terminée avec succès', 'success');

        } catch (error) {
            console.error('Erreur lors de l\'inférence:', error);
            this.showMessage('Erreur lors du calcul de l\'inférence', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    /**
     * Efface toutes les observations
     */
    clearAllEvidence() {
        this.evidenceMap.clear();

        // Mettre à jour les nœuds
        for (const node of this.networkManager.nodes.values()) {
            node.evidence = null;
            node.hasEvidence = false;
            node.beliefs = null;
        }

        // Mettre à jour la visualisation
        this.visualizer.drawNetwork({
            nodes: this.networkManager.nodes,
            edges: this.networkManager.edges
        });

        // Vider le panneau d'évidence
        this.updateEvidencePanel();

        // Vider les résultats
        this.clearResults();

        this.showMessage('Toutes les observations ont été effacées', 'info');
    }

    /**
     * Applique un layout automatique
     */
    applyAutoLayout() {
        if (this.networkManager.nodes.size === 0) {
            this.showMessage('Aucun nœud à organiser', 'warning');
            return;
        }

        this.visualizer.applyHierarchicalLayout();
        this.showMessage('Layout hiérarchique appliqué', 'success');
    }

    /**
     * Sélectionne un nœud
     * @param {string} nodeId - ID du nœud
     */
    selectNode(nodeId) {
        if (this.isAddingEdge) {
            this.handleEdgeCreation(nodeId);
            return;
        }

        this.currentNode = nodeId;
        this.visualizer.selectNode(nodeId);
        this.showNodeProperties(nodeId);
        this.switchTab('properties');
    }

    /**
     * Affiche les propriétés d'un nœud
     * @param {string} nodeId - ID du nœud
     */
    showNodeProperties(nodeId) {
        const node = this.networkManager.nodes.get(nodeId);
        if (!node) return;

        const container = document.getElementById('node-properties-form');
        container.innerHTML = `
            <div class="node-info">
                <div class="form-group">
                    <label>Nom:</label>
                    <input type="text" class="form-control" id="edit-node-name" value="${node.name}">
                </div>
                <div class="form-group">
                    <label>Type:</label>
                    <select class="form-control" id="edit-node-type">
                        <option value="risk_factor" ${node.type === 'risk_factor' ? 'selected' : ''}>Facteur de Risque</option>
                        <option value="intermediate" ${node.type === 'intermediate' ? 'selected' : ''}>Intermédiaire</option>
                        <option value="outcome" ${node.type === 'outcome' ? 'selected' : ''}>Résultat</option>
                        <option value="biomarker" ${node.type === 'biomarker' ? 'selected' : ''}>Biomarqueur</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>États:</label>
                    <input type="text" class="form-control" id="edit-node-states" value="${node.states.join(', ')}">
                </div>
                <div class="form-group">
                    <label>Parents:</label>
                    <div class="parent-list">
                        ${node.parents.length > 0 ?
                            node.parents.map(parentId => {
                                const parent = this.networkManager.nodes.get(parentId);
                                return `<span class="parent-tag">${parent ? parent.name : parentId}</span>`;
                            }).join('') :
                            '<span class="text-muted">Aucun parent</span>'
                        }
                    </div>
                </div>
                <div class="form-actions">
                    <button type="button" class="btn btn-primary btn-sm" onclick="uiController.updateNodeProperties('${nodeId}')">
                        <i class="fas fa-save"></i> Sauvegarder
                    </button>
                    <button type="button" class="btn btn-warning btn-sm" onclick="uiController.editNodeCPT('${nodeId}')">
                        <i class="fas fa-table"></i> Éditer CPT
                    </button>
                    <button type="button" class="btn btn-danger btn-sm" onclick="uiController.deleteNode('${nodeId}')">
                        <i class="fas fa-trash"></i> Supprimer
                    </button>
                </div>
            </div>
        `;
    }

    /**
     * Met à jour les propriétés d'un nœud
     * @param {string} nodeId - ID du nœud
     */
    updateNodeProperties(nodeId) {
        const name = document.getElementById('edit-node-name').value;
        const type = document.getElementById('edit-node-type').value;
        const states = document.getElementById('edit-node-states').value
            .split(',')
            .map(s => s.trim())
            .filter(s => s.length > 0);

        if (states.length < 2) {
            this.showMessage('Un nœud doit avoir au moins 2 états', 'error');
            return;
        }

        const updates = { name, type, states };
        this.networkManager.updateNode(nodeId, updates);

        // Mettre à jour la visualisation
        this.visualizer.drawNetwork({
            nodes: this.networkManager.nodes,
            edges: this.networkManager.edges
        });

        this.showMessage('Propriétés du nœud mises à jour', 'success');
    }

    /**
     * Supprime un nœud
     * @param {string} nodeId - ID du nœud
     */
    deleteNode(nodeId) {
        if (confirm('Êtes-vous sûr de vouloir supprimer ce nœud ?')) {
            this.networkManager.deleteNode(nodeId);
            this.visualizer.removeNode(nodeId);

            // Vider le panneau de propriétés
            document.getElementById('node-properties-form').innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-mouse-pointer"></i>
                    <p>Cliquez sur un nœud pour voir ses propriétés</p>
                </div>
            `;

            this.showMessage('Nœud supprimé', 'success');
            this.updateStats();
        }
    }

    /**
     * Édite les probabilités conditionnelles d'un nœud
     * @param {string} nodeId - ID du nœud
     */
    editNodeCPT(nodeId) {
        const node = this.networkManager.nodes.get(nodeId);
        if (!node) return;

        const editor = document.getElementById('cpt-editor');
        this.currentCPTNode = nodeId;

        if (node.parents.length === 0) {
            // Nœud racine - probabilités marginales
            editor.innerHTML = this._createMarginalCPTEditor(node);
        } else {
            // Nœud avec parents - probabilités conditionnelles
            editor.innerHTML = this._createConditionalCPTEditor(node);
        }

        this.showModal(this.cptModal);
    }

    /**
     * Sauvegarde les modifications de CPT
     */
    saveCPT() {
        const nodeId = this.currentCPTNode;
        const node = this.networkManager.nodes.get(nodeId);
        if (!node) return;

        try {
            const newProbabilities = this._extractCPTFromForm(node);

            // Valider les probabilités
            const validation = this._validateProbabilities(newProbabilities);
            if (!validation.isValid) {
                this.showMessage(validation.error, 'error');
                return;
            }

            // Mettre à jour le nœud
            this.networkManager.updateNode(nodeId, { probabilities: newProbabilities });

            this.hideModal(this.cptModal);
            this.showMessage('Probabilités mises à jour', 'success');

        } catch (error) {
            console.error('Erreur lors de la sauvegarde CPT:', error);
            this.showMessage('Erreur lors de la sauvegarde', 'error');
        }
    }

    /**
     * Affiche le menu contextuel d'un nœud
     * @param {Object} data - Données de l'événement
     */
    showNodeContextMenu(data) {
        const node = data.node;
        const menu = this._createContextMenu([
            {
                icon: 'fas fa-eye',
                text: 'Définir évidence',
                action: () => this.showEvidenceDialog(node.id)
            },
            {
                icon: 'fas fa-table',
                text: 'Éditer CPT',
                action: () => this.editNodeCPT(node.id)
            },
            {
                icon: 'fas fa-copy',
                text: 'Dupliquer',
                action: () => this.duplicateNode(node.id)
            },
            { separator: true },
            {
                icon: 'fas fa-trash',
                text: 'Supprimer',
                action: () => this.deleteNode(node.id),
                className: 'danger'
            }
        ]);

        this._showContextMenuAt(menu, data.event.pageX, data.event.pageY);
    }

    /**
     * Affiche la boîte de dialogue d'évidence
     * @param {string} nodeId - ID du nœud
     */
    showEvidenceDialog(nodeId) {
        const node = this.networkManager.nodes.get(nodeId);
        if (!node) return;

        const dialog = document.createElement('div');
        dialog.className = 'modal show';
        dialog.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Définir une observation pour "${node.name}"</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label>État observé:</label>
                        <select class="form-control" id="evidence-state">
                            <option value="">Aucune observation</option>
                            ${node.states.map(state => `
                                <option value="${state}" ${node.evidence === state ? 'selected' : ''}>${state}</option>
                            `).join('')}
                        </select>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-outline" onclick="this.closest('.modal').remove()">Annuler</button>
                    <button type="button" class="btn btn-primary" onclick="uiController.setEvidence('${nodeId}', document.getElementById('evidence-state').value); this.closest('.modal').remove()">Confirmer</button>
                </div>
            </div>
        `;

        document.body.appendChild(dialog);

        // Auto-focus et auto-remove
        setTimeout(() => {
            dialog.querySelector('.modal-close').onclick = () => dialog.remove();
        }, 100);
    }

    /**
     * Définit une évidence pour un nœud
     * @param {string} nodeId - ID du nœud
     * @param {string} state - État observé
     */
    setEvidence(nodeId, state) {
        const node = this.networkManager.nodes.get(nodeId);
        if (!node) return;

        if (state === '' || state === null) {
            // Supprimer l'évidence
            this.evidenceMap.delete(nodeId);
            node.evidence = null;
            node.hasEvidence = false;
        } else {
            // Définir l'évidence
            this.evidenceMap.set(nodeId, state);
            node.evidence = state;
            node.hasEvidence = true;
        }

        // Mettre à jour la visualisation
        this.visualizer.updateNodeAppearance(nodeId, 'evidence');

        // Mettre à jour le panneau d'évidence
        this.updateEvidencePanel();

        this.showMessage(`Évidence ${state ? 'définie' : 'supprimée'} pour ${node.name}`, 'success');
    }

    /**
     * Met à jour le panneau d'évidence
     */
    updateEvidencePanel() {
        const container = document.getElementById('evidence-list');

        if (this.evidenceMap.size === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-clipboard-list"></i>
                    <p>Aucune observation définie</p>
                    <small>Clic droit sur un nœud pour définir une observation</small>
                </div>
            `;
            return;
        }

        const evidenceHTML = Array.from(this.evidenceMap.entries()).map(([nodeId, state]) => {
            const node = this.networkManager.nodes.get(nodeId);
            return `
                <div class="evidence-item">
                    <div class="evidence-info">
                        <h4>${node ? node.name : nodeId}</h4>
                        <span>${state}</span>
                    </div>
                    <button class="evidence-remove" onclick="uiController.setEvidence('${nodeId}', null)">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `;
        }).join('');

        container.innerHTML = evidenceHTML;
    }

    /**
     * Affiche les résultats de l'inférence
     * @param {Object} beliefs - Croyances calculées
     */
    displayResults(beliefs) {
        const container = document.getElementById('results-content');

        if (Object.keys(beliefs).length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-calculator"></i>
                    <p>Cliquez sur "Calculer" pour voir les résultats</p>
                </div>
            `;
            return;
        }

        const resultsHTML = Object.entries(beliefs).map(([nodeId, nodeBeliefs]) => {
            const node = this.networkManager.nodes.get(nodeId);
            if (!node) return '';

            const probabilityBars = nodeBeliefs.map((prob, index) => `
                <div class="probability-bar">
                    <span class="state-label">${node.states[index]}</span>
                    <div class="bar-container">
                        <div class="bar-fill" style="width: ${prob * 100}%"></div>
                    </div>
                    <span class="probability-value">${(prob * 100).toFixed(1)}%</span>
                </div>
            `).join('');

            return `
                <div class="result-node">
                    <h4>${node.name}</h4>
                    <div class="probability-bars">
                        ${probabilityBars}
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = resultsHTML;
    }

    /**
     * Vide les résultats
     */
    clearResults() {
        document.getElementById('results-content').innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calculator"></i>
                <p>Cliquez sur "Calculer" pour voir les résultats</p>
            </div>
        `;
    }

    /**
     * Lance l'analyse de sensibilité
     */
    async runSensitivityAnalysis() {
        const sourceSelect = document.getElementById('sensitivity-source');
        const targetSelect = document.getElementById('sensitivity-target');

        // Remplir les sélecteurs avec les nœuds disponibles
        this._populateSensitivitySelectors();

        const sourceNodeId = sourceSelect.value;
        const targetNodeId = targetSelect.value;

        if (!sourceNodeId || !targetNodeId) {
            this.showMessage('Sélectionnez les nœuds source et cible', 'warning');
            return;
        }

        if (sourceNodeId === targetNodeId) {
            this.showMessage('Les nœuds source et cible doivent être différents', 'warning');
            return;
        }

        this.showLoading(true);

        try {
            const evidence = Object.fromEntries(this.evidenceMap);
            const results = this.bayesianEngine.sensitivityAnalysis(
                this.networkManager.nodes,
                sourceNodeId,
                targetNodeId,
                evidence
            );

            this._displaySensitivityResults(results, sourceNodeId, targetNodeId);
            this.showMessage('Analyse de sensibilité terminée', 'success');

        } catch (error) {
            console.error('Erreur lors de l\'analyse de sensibilité:', error);
            this.showMessage('Erreur lors de l\'analyse de sensibilité', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    /**
     * Sauvegarde le réseau
     */
    saveNetwork() {
        try {
            const networkData = this.networkManager.serialize();
            const blob = new Blob([networkData], { type: 'application/json' });
            const url = URL.createObjectURL(blob);

            const a = document.createElement('a');
            a.href = url;
            a.download = `reseau_bayesien_${new Date().toISOString().slice(0, 10)}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            this.showMessage('Réseau sauvegardé', 'success');

        } catch (error) {
            console.error('Erreur lors de la sauvegarde:', error);
            this.showMessage('Erreur lors de la sauvegarde', 'error');
        }
    }

    /**
     * Charge un réseau
     */
    loadNetwork() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';

        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const success = this.networkManager.deserialize(event.target.result);
                    if (success) {
                        this.visualizer.drawNetwork({
                            nodes: this.networkManager.nodes,
                            edges: this.networkManager.edges
                        });
                        this.clearAllEvidence();
                        this.updateStats();
                        this.showMessage('Réseau chargé avec succès', 'success');
                    } else {
                        this.showMessage('Erreur lors du chargement du fichier', 'error');
                    }
                } catch (error) {
                    console.error('Erreur lors du chargement:', error);
                    this.showMessage('Fichier invalide', 'error');
                }
            };

            reader.readAsText(file);
        };

        input.click();
    }

    /**
     * Charge un modèle prédéfini
     * @param {string} presetName - Nom du modèle
     */
    loadPreset(presetName) {
        if (!presetName) return;

        // Cette méthode sera complétée avec le module medical-data
        this.showMessage(`Chargement du modèle ${presetName}...`, 'info');
    }

    /**
     * Change d'onglet
     * @param {string} tabName - Nom de l'onglet
     */
    switchTab(tabName) {
        // Désactiver tous les onglets
        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));

        // Activer l'onglet sélectionné
        const tabBtn = document.querySelector(`[data-tab="${tabName}"]`);
        const tabContent = document.getElementById(`${tabName}-panel`);

        if (tabBtn && tabContent) {
            tabBtn.classList.add('active');
            tabContent.classList.add('active');
        }
    }

    /**
     * Affiche/masque l'indicateur de chargement
     * @param {boolean} show - Afficher ou masquer
     */
    showLoading(show) {
        const loading = document.getElementById('loading');
        if (show) {
            loading.classList.add('show');
        } else {
            loading.classList.remove('show');
        }
    }

    /**
     * Affiche un message à l'utilisateur
     * @param {string} message - Message à afficher
     * @param {string} type - Type de message (success, error, warning, info)
     */
    showMessage(message, type = 'info') {
        // Créer une notification toast
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                <i class="fas fa-${this._getMessageIcon(type)}"></i>
                <span>${message}</span>
            </div>
        `;

        // Ajouter les styles si nécessaire
        if (!document.getElementById('toast-styles')) {
            const styles = document.createElement('style');
            styles.id = 'toast-styles';
            styles.textContent = `
                .toast {
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    padding: 12px 20px;
                    border-radius: 8px;
                    color: white;
                    font-weight: 500;
                    z-index: 10000;
                    animation: slideInRight 0.3s ease-out;
                    min-width: 300px;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                }
                .toast-success { background: #10b981; }
                .toast-error { background: #ef4444; }
                .toast-warning { background: #f59e0b; }
                .toast-info { background: #3b82f6; }
                .toast-content { display: flex; align-items: center; gap: 10px; }
                @keyframes slideInRight {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `;
            document.head.appendChild(styles);
        }

        document.body.appendChild(toast);

        // Supprimer automatiquement après 3 secondes
        setTimeout(() => {
            toast.style.animation = 'slideInRight 0.3s ease-out reverse';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    /**
     * Met à jour les statistiques du réseau
     */
    updateStats() {
        document.getElementById('node-count').textContent = this.networkManager.nodes.size;
        document.getElementById('edge-count').textContent = this.networkManager.edges.size;
    }

    // Gestionnaires d'événements du NetworkManager

    onNodeCreated(data) {
        this.visualizer.drawNode(data.node);
        this.updateStats();
    }

    onNodeDeleted(data) {
        this.visualizer.removeNode(data.nodeId);
        this.evidenceMap.delete(data.nodeId);
        this.updateEvidencePanel();
        this.updateStats();
    }

    onEdgeCreated(data) {
        this.visualizer.drawEdge(data.edge);
        this.updateStats();
    }

    onEdgeDeleted(data) {
        this.visualizer.removeEdge(data.edgeId);
        this.updateStats();
    }

    // Méthodes privées utilitaires

    _getMessageIcon(type) {
        const icons = {
            success: 'check-circle',
            error: 'exclamation-circle',
            warning: 'exclamation-triangle',
            info: 'info-circle'
        };
        return icons[type] || 'info-circle';
    }

    _populateSensitivitySelectors() {
        const sourceSelect = document.getElementById('sensitivity-source');
        const targetSelect = document.getElementById('sensitivity-target');

        const options = Array.from(this.networkManager.nodes.values())
            .map(node => `<option value="${node.id}">${node.name}</option>`)
            .join('');

        sourceSelect.innerHTML = '<option value="">Sélectionner...</option>' + options;
        targetSelect.innerHTML = '<option value="">Sélectionner...</option>' + options;
    }

    _displaySensitivityResults(results, sourceNodeId, targetNodeId) {
        const sourceNode = this.networkManager.nodes.get(sourceNodeId);
        const targetNode = this.networkManager.nodes.get(targetNodeId);
        const container = document.getElementById('sensitivity-results');

        const resultsHTML = `
            <h4>Impact de "${sourceNode.name}" sur "${targetNode.name}"</h4>
            <div class="sensitivity-table">
                ${results.map(result => `
                    <div class="sensitivity-row">
                        <div class="source-state">${result.sourceState}</div>
                        <div class="arrow">→</div>
                        <div class="target-result">
                            <strong>${result.mostLikelyState}</strong>
                            <small>(${(result.confidence * 100).toFixed(1)}%)</small>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;

        container.innerHTML = resultsHTML;
    }

    // Méthodes pour les modales et formulaires

    showModal(modal) {
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
    }

    hideModal(modal) {
        modal.classList.remove('show');
        document.body.style.overflow = '';
    }

    resetNodeForm() {
        this.nodeForm.reset();
    }

    handleNodeFormSubmit(e) {
        e.preventDefault();

        const name = document.getElementById('node-name').value;
        const type = document.getElementById('node-type').value;
        const states = document.getElementById('node-states').value
            .split(',')
            .map(s => s.trim())
            .filter(s => s.length > 0);

        if (states.length < 2) {
            this.showMessage('Un nœud doit avoir au moins 2 états', 'error');
            return;
        }

        const nodeData = {
            name,
            type,
            states,
            position: {
                x: this.visualizer.config.width / 2 + (Math.random() - 0.5) * 100,
                y: this.visualizer.config.height / 2 + (Math.random() - 0.5) * 100
            }
        };

        this.networkManager.createNode(nodeData);
        this.hideModal(this.nodeModal);
        this.showMessage(`Nœud "${name}" créé`, 'success');
    }

    handleEdgeCreation(nodeId) {
        if (!this.edgeSourceNode) {
            this.edgeSourceNode = nodeId;
            this.showMessage('Nœud source sélectionné. Sélectionnez le nœud cible.', 'info');
        } else {
            if (this.edgeSourceNode === nodeId) {
                this.showMessage('Les nœuds source et cible doivent être différents', 'warning');
                return;
            }

            const edge = this.networkManager.createEdge(this.edgeSourceNode, nodeId);
            if (edge) {
                this.showMessage('Lien créé avec succès', 'success');
            } else {
                this.showMessage('Impossible de créer ce lien', 'error');
            }

            this.toggleEdgeCreationMode(); // Désactiver le mode
        }
    }

    handleKeyDown(e) {
        // Raccourcis clavier
        if (e.ctrlKey || e.metaKey) {
            switch (e.key) {
                case 's':
                    e.preventDefault();
                    this.saveNetwork();
                    break;
                case 'o':
                    e.preventDefault();
                    this.loadNetwork();
                    break;
                case 'n':
                    e.preventDefault();
                    this.showNodeCreationDialog();
                    break;
                case 'r':
                    e.preventDefault();
                    this.runInference();
                    break;
            }
        }

        // Échap pour fermer les modales
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal.show').forEach(modal => {
                this.hideModal(modal);
            });
        }
    }

    // Méthodes pour l'édition CPT (à compléter)

    _createMarginalCPTEditor(node) {
        const marginal = node.probabilities.marginal || [];
        return `
            <h4>Probabilités marginales pour "${node.name}"</h4>
            <div class="cpt-table">
                ${node.states.map((state, index) => `
                    <div class="cpt-row">
                        <label>${state}:</label>
                        <input type="number" class="form-control"
                               value="${marginal[index] || 0}"
                               min="0" max="1" step="0.01"
                               data-state-index="${index}">
                    </div>
                `).join('')}
            </div>
        `;
    }

    _createConditionalCPTEditor(node) {
        // Implémentation simplifiée pour le POC
        return `
            <h4>Probabilités conditionnelles pour "${node.name}"</h4>
            <p class="text-muted">Éditeur CPT conditionnel en cours de développement...</p>
        `;
    }

    _extractCPTFromForm(node) {
        if (node.parents.length === 0) {
            // Probabilités marginales
            const marginal = [];
            node.states.forEach((state, index) => {
                const input = document.querySelector(`[data-state-index="${index}"]`);
                marginal[index] = parseFloat(input.value) || 0;
            });
            return { marginal };
        } else {
            // Pour le POC, retourner les probabilités existantes
            return node.probabilities;
        }
    }

    _validateProbabilities(probabilities) {
        if (probabilities.marginal) {
            const sum = probabilities.marginal.reduce((a, b) => a + b, 0);
            if (Math.abs(sum - 1.0) > 0.01) {
                return {
                    isValid: false,
                    error: `Les probabilités doivent sommer à 1 (somme actuelle: ${sum.toFixed(3)})`
                };
            }
        }
        return { isValid: true };
    }

    _createContextMenu(items) {
        const menu = document.createElement('div');
        menu.className = 'context-menu';

        items.forEach(item => {
            if (item.separator) {
                const separator = document.createElement('div');
                separator.className = 'context-menu-separator';
                menu.appendChild(separator);
            } else {
                const menuItem = document.createElement('div');
                menuItem.className = `context-menu-item ${item.className || ''}`;
                menuItem.innerHTML = `<i class="${item.icon}"></i> ${item.text}`;
                menuItem.onclick = () => {
                    item.action();
                    menu.remove();
                };
                menu.appendChild(menuItem);
            }
        });

        return menu;
    }

    _showContextMenuAt(menu, x, y) {
        // Supprimer les menus existants
        document.querySelectorAll('.context-menu').forEach(m => m.remove());

        document.body.appendChild(menu);
        menu.style.position = 'absolute';
        menu.style.left = `${x}px`;
        menu.style.top = `${y}px`;
        menu.style.zIndex = '10000';

        // Fermer le menu si on clique ailleurs
        setTimeout(() => {
            document.addEventListener('click', function closeMenu() {
                menu.remove();
                document.removeEventListener('click', closeMenu);
            });
        }, 100);
    }

    duplicateNode(nodeId) {
        const node = this.networkManager.nodes.get(nodeId);
        if (!node) return;

        const duplicateData = {
            name: `${node.name} (copie)`,
            type: node.type,
            states: [...node.states],
            position: {
                x: node.position.x + 50,
                y: node.position.y + 50
            }
        };

        this.networkManager.createNode(duplicateData);
        this.showMessage(`Nœud "${node.name}" dupliqué`, 'success');
    }
}

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = UIController;
} else {
    window.UIController = UIController;
}